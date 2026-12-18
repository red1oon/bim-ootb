<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — RVT LANE: the entry point for "resume rvt"

```
SCOPE: everything about Revit .rvt files — reading them (Viewer trial, local instrument), the data they carry (family parameters,
4D/5D census), writing back into them (page seals, record checksums, the one-value proof), the change file for a Revit add-in, and the
films and guides that show it. This file is an INDEX + the ordered next work: the measured detail stays in the sections it links to,
never copied here. Read the log after every run (Log Mandate). Spec before code. Counts only in this repo: the team's .rvt sets, their
names, paths and outputs stay on this machine (~/.cache/rvt_bridge/), never in a diff, PR, film or guide.
Created 2026-12-16 (owner: "Can we lump these into a RVT lane and new session just 'resume rvt'?").
```

**MASTER COPY (moved 2026-12-18, owner: "move the prompt to bim-ootb/prompts as was used to be for updated copies"):** this file in bim-ootb `prompts/` is the one to edit; bim-compiler `prompts/RVT_LANE.md` is a pointer. Paths: `scripts/rvt_bridge/…`, `docs/…` and the other `prompts/*.md` named below are in **bim-compiler** unless marked; `modeller/…`, `viewer/…`, `common/…`, `tools/rvt-vault/…` are in **bim-ootb**. History: `prompts/archive/RVT_LANE_resume_history_2026-12-15_to_17.md` (here).

## ⚖ OWNER DECISIONS (2026-12-16, verbatim; they rank above every item below)
> *"If rvtio is active use it instead since it's on machine and can work efficiently without maintaining a fork. The 4D lane work on this is
> also managed by this rvt lane until the questions raised and objective tied to them settled. It be backward compatible with IFC only source
> but also harvested lessons. Check if left out anything related."*
1. **RvtIO is the WRITE ENGINE** (MIT, mahach666; active: last push 2026-12-15; on this machine, built from source). We do NOT fork or patch it:
   pin a commit, update by pulling, report problems upstream. Our own page layer (`scripts/rvt_bridge/rvt_pages.py`) and W-RVT-A0 stay as the
   INDEPENDENT CHECKER, so every written file is still judged by two implementations. **Measured scope (2026-12-16, its `--help`, its
   `docs/writing.md` write-capability matrix, and `save-as --check`):** parameter edits, single or batched (`set-parameter`,
   `SetParameters`), family parameters in .rfa, wall base / top offsets; NO general move or delete; local non-workshared Revit 2020–2027 only.
   **Set 1 (8 files) and the 2 public files pass `save-as --check` (FILE level only; per EDIT, 0 of 136 accepted, 2026-12-16,
   §RVT-WRITE-NUMERIC); set 2 is a CLOUD model: refused ("cloud-model") → read-only.** Consequence: the
   Modeller's change file is applied by RvtIO on Linux (Route B with no Revit at all) for `set_param` ops; `move` / `delete` stay in
   `not_applied_here` (reason `rvtio_unsupported`). The C# add-in (`feat/rvtdelta-addin-core`, no PR) is SUPERSEDED: kept, not continued.
2. **The RVT-related 4D work is managed by THIS lane** until its questions and objective are settled: 4D_MODEL_INTEGRITY §Q.69 (the referee),
   the building-DB frame / scale gate, and any ".rvt" rung. Objective: decide, by measurement, whether lessons harvested from .rvt make the 4D
   schedule better, without breaking IFC-only buildings. "resume 4D" keeps D1 / D3 / D4 and everything not about .rvt.
3. **Backward compatible with IFC-only sources, plus harvested lessons:** every feature built here must give IDENTICAL results on an
   IFC-only building (witness: before / after on the residents, byte-equal or count-equal, logged); .rvt data only ADDS a rung or evidence when
   present (top of the yellow ladder, with its provenance). A lesson harvested from .rvt reaches IFC-only buildings only as a RULE that passes
   the held-out-building test (scored on a building it was not tuned on), carrying its citation, never as a silent default.

**Decided the same day, after the engine review (owner: "Yes. The cloud rvts Revit add-on is it what we created here for Revit users?"):**
4. **Two write paths, ONE change file.** Local, non-workshared .rvt → RvtIO writes it on this machine (no Revit). Cloud / workshared .rvt
   (RvtIO refuses them; set 2 is one) → the REVIT ADD-IN, run by the Revit user inside their own Revit: Revit opens the cloud model itself,
   applies the change file through its public API, and syncs. The add-in is therefore UN-PARKED for that case (the owner's "no Windows Revit
   hassle" was about OUR testing; a Revit user already has Revit). State: `RvtDelta.Core` (every decision: file-version guard, frame fit,
   per-element id checks, result file) compiles on Linux, bim-ootb branch `feat/rvtdelta-addin-core`, no PR; its witness W-RVTDELTA-CORE and the
   thin Revit adapter are not written. The adapter needs one Revit machine to build and test (a partner's or the owner's, once).
   **→ PARKED again, for a reason this time (owner 2026-12-16: *"If users just work on their stored local copy, the cloud add-on doesn't
   arise? … I think not touching their cloud is for their security but we can park the plan for later."*):** we do not touch a user's cloud
   (their security). Users who want a hand-back work on a STANDALONE local copy (one "Detach / Save As" in Revit if their copy is still
   cloud-flagged); RvtIO then writes it. No add-in of any kind is needed on the user's side for local files. Resume the add-in only on the
   owner's word.
5. **Engine risks named (review 2026-12-16):** both readers are young and single-maintainer (RvtIO created 2026-10-31, ~1,034 commits by its
   author, weekly releases v0.7–v0.9; rvt-rs created 2026-04, ~1,885 commits, weekly releases to v0.29; both read Revit 2027 today). Each new
   Revit year is a gap until they catch up. Mitigations: pin both; our page checker stays the independent judge; the change file stays
   engine-neutral (RvtIO or the add-in can apply it); re-run the witnesses on a file saved by each new Revit release before trusting a new
   reader version. The Revit EULA reverse-engineering point (§RVT-WRITEBACK-STUDY w6): decided by the owner, see decision 6.

6. **Reverse engineering: PROCEED under interoperability, the licensed user's prerogative** (owner 2026-12-16, verbatim: *"Where does the
   reverse engineering question touch? It should proceed under interoperability licensed users perogative."*). This CLOSES the open point
   §RVT-WRITEBACK-STUDY w6 as the owner's decision. Where it touches, so the boundary stays visible: (a) we READ the file format with
   third-party clean-room readers (rvt-rs, RvtIO), never Revit's program code; (b) our own observation work (A0 byte comparisons, the page
   code port, the record framing learned from RvtIO's MIT source) runs only on files saved by the team's licensed Revit or under a stated
   licence; (c) no Autodesk binary is ever disassembled, no Autodesk SDK is used by the readers or the writer (the Revit add-in uses Revit's
   public API inside the user's own licensed Revit, which is ordinary add-in use). Keep these three lines true; a step that would break one
   goes back to the owner first.
7. **Cloud models and local copies (2026-12-16, owner: "Don't Revit cloud users store theirs locally first as copy?"):** they do hold local
   copies, but a copy of a cloud model stays FLAGGED as a cloud model (set 2 is exactly that: local files, RvtIO says `cloud-model`), and an edit
   to it does not flow back to the cloud model. RvtIO's refusal is its own policy (no fork, decision 1). Two supported routes: the user
   DETACHES / saves a standalone local copy in Revit (then RvtIO writes it), or the add-in applies the change inside Revit on the cloud model
   itself (decision 4). Unmeasured, not to be assumed: what Revit does when it opens an edited copy that is still cloud-flagged.

8. **Proof without Revit, Revit feedback later (owner 2026-12-16, verbatim):** *"I rather we programmatically prove it without [rebooting to Windows], by
   checking it opens back out OK with comparing with IFC version to measure fidelity."* and *"Thus resume completing the full read and full write back
   capability."* The Windows / real-Revit check (G10 a–e) stays on the list but is NOT a gate for building. One public test file (a window Mark written
   by RvtIO) went to the owner's BIM colleague for 2026-12-17 (checklist in the Drive folder "Revit open test 2026-12-16"; counts only here).
9. **SEPARATION OF CONCERN (owner 2026-12-16, verbatim):** *"Separation of concern so that feedback only impact a control/config pattern."* Meaning:
   what Revit says about a write (opened / refused / warned) changes ONE DATA TABLE (§RVT-PARITY, the capability table), never engine or UI code.

**PRIOR ART (2026-12-18): who else builds on rvt-rs / RvtIO, and where we stand = `prompts/RVT_PRIOR_ART.md` (rvt-ballet is ahead on first open; R3 boxes-first moves up).**

**LARGE FILES (> 160 MB, the 1 GB+ models): the compact consolidated spec + roadmap R1-R6 = `prompts/LargeRVT.md` (2026-12-18).**

**FIELD SET v0 (2026-12-17): which fields go back into the .rvt, their validation ladder and the IFC-overlay route for rooms / doors = `prompts/RVT_FIELDSET.md`.**

## ⚖ OWNER DECISION 11 (2026-12-18, verbatim; ranks with decisions 1-10; WITHDRAWS the last Revit visit)
> *"Proceed on open. As stated, the Revit visit has been too much and prefer we code best to what has landed. The final test will be moot formality"*
**Reading:** NO more Revit visits, not even the one POC visit (`~/rvt_luggage/final_poc/` stays as an archive, not a task). Every write kind is built and released on what has LANDED: Revit's own visit-3 verdicts (wall move, column Location, delete, retype accepted; Mark opened) + our two-reader reopen checks. The control table already lets `two_reader_proven` through (`min_status_to_apply`), so this is data, not code (decision 9). Consequences: next item 3 (the visit) is withdrawn; "faster than Revit" stays NOT claimed (no Revit timing will be taken), only our own measured numbers are stated; the tuple writer's "box follows Location" stays an inference, written as such wherever it is shown.

## ⚖ OWNER DECISION 10 (2026-12-17 night, verbatim; it ranks with decisions 1-9 and WITHDRAWS the idea of building element creation)
> *"I reckoned we shouldn't bypass Revit main role to create and ours merely to maintain and interoperate, pursue more working layers and write back for seamless usage. Objective is for licensed users able to deploy to mobile remote use and more such lesser work but via different devices."*
**Reading:** Revit CREATES; this lane MAINTAINS and INTEROPERATES. So: NO element creation (insert / wall / slab / roof / shell / loft ...), no creation oracle, no extra Revit step for it. The work is more WORKING LAYERS over existing elements (parameters, type, position, delete, status / comments, levels as data) and the WRITE-BACK that makes them seamless: a licensed user works on a phone or another device (capture an edit as a small change file; the file never leaves the licensed user's side), and the licensed machine applies it to their own local copy with the local writer (no network). **Honest state against the film "REVIT REUSE" claims (2026-12-17):** file-level writes of Mark / delete / retype / wall move / column location are read back by Revit 2026.1 (public sample); the Modeller button **Save back to Revit (trial)** wires ONLY Mark / Comments; move / delete / retype go through the change file builder (`modeller/rvt_delta.js`: move, delete, set_param) and the Linux writers, NOT yet one button, and retype is not in the change-file vocabulary yet; the column box lagging the location is addressed by the tuple writer (not Revit-proven); the "2D to 7D + ERP" handoff card is intent: the .rvt 4D/5D census found no construction schedule or cost in 16 files (one phase, cost zero), 6D / 7D have no .rvt evidence, and ERP integration is shown for IFC buildings only.
**Next in this direction (ordered, offline):** (1) one change-file vocabulary for set_param / move / delete / retype and ONE apply path (RvtIO for parameters, our tuple writer for move, our delete) with the capability table deciding what is written; (2) wire the Modeller save-back to it for those four kinds; (3) the device story: a phone-side edit = a signed change file (the data relay already exists, `docs/DistributedERP.md`), applied on the licensed desktop; (4) more read layers for light work on a phone (levels, rooms, schedules, parameters, marks) from the .rvt, counts only for private sets.

## ⚖ OWNER DECISION 12 (2026-12-18, verbatim; ranks with decisions 1-11)
> *"I think it should travel as a set - our Data-First motto."*
**Reading (for §RVT-RICH-DATA's extension overlay):** (1) the overlay lives in SQLite OUTSIDE the IFC-derived tables, keyed by GlobalId + Revit ElementId, every row with source, file SHA-256, read time, confidence / YELLOW; (2) it TRAVELS in our IFC export as clearly named NON-STANDARD property sets with ONE fixed prefix (never `Pset_` / `Qto_`, reserved by buildingSMART), so any IFC tool shows it as properties and our own IFC import reads it back into the overlay; (3) what is not a property value (constraint graphs, formulas, profiles) travels as text values in those psets that reference GlobalIds; (4) default ON; a "standard-only" export switch leaves them out for a client who demands a clean file. Hosting itself IS in IFC (`IfcRelVoidsElement` / `IfcRelFillsElement`): only the behaviour (the door follows the wall) and Revit's rules (constraints, formulas, options, worksets) are overlay — never a copy of what IFC holds.

## ▶ RESUME HERE — CURRENT STATE (updated at the session close 2026-12-18; the ONE resume block. "resume rvt" now covers .rvt AND .nwd (Navisworks, owner 2026-12-18). The stacked session blocks of 2026-12-16/17 moved verbatim to `prompts/archive/RVT_LANE_resume_history_2026-12-15_to_17.md`)
**Goal (owner):** native .rvt use for LICENSED Revit users = full read + write-back of EXISTING elements, proven without Revit (decision 8), Revit's verdict arriving as DATA (decision 9); Revit creates, we maintain and interoperate (decision 10).
**Standing owner rules:** counts only for the team's private .rvt sets (names, paths, ids, values stay in `~/.cache/rvt_bridge/`); public MIT sample only in films / guides · credit RvtIO, rvt-rs, reviter · cloud / workshared models are READ-ONLY (users hand back a standalone local copy) · no element creation · no git push from Windows · Revit visits: NONE (decision 11, 2026-12-18: code best to what has landed; the POC bundle `~/rvt_luggage/final_poc/` is an archive).
**Where it stands, measured (detail = the linked section; do not re-derive):**
| layer | state | evidence |
|---|---|---|
| Read, small (≤ 100 MB tab, ≤ 160 MB after the dialog) | Viewer + Modeller, IFC equal to the native reader 8 / 8 | MODELLER_MASTER §RVT-WASM-MEM, §RVT-OPEN-VIEWER |
| Read, big (> 160 MB) | **Viewer AND Modeller** through the local instrument `tools/rvt-vault` 0.3.0 (any size), the SQLite twin whole (ElementIds + Revit Mark / Comments + identity + SHA-256), live progress in the status line; 1.1 GB file: first open 168–229 s (instrument 7.3 GB, Modeller tab 3.0–3.4 GB), **reopen 34 s** (convert once: the reader is not run) | `prompts/LargeRVT.md` §2 item 6, §4b; bim-ootb #4074 #4076 |
| Faster than Revit? | **NOT MEASURED, so not claimed.** Ours, 1.1 GB file: reopen 34 s in the Modeller (2.6 s to recognise the file + its import); the Viewer's import of the same model took ~8 s, so a Viewer reopen should be near 10 s (UNMEASURED: the cache witness ran in the Modeller). Revit's own open time of the same file has never been measured. The only fair answer is one side-by-side timing (next item 3) | — |
| Navisworks (.nwd / .nwc / .nwf) | **first rung read (W-NWD-R1 PASS 10 / 0): ids survive, no loader built yet;** prior art: An open clean-room reader exists: NwcIO (MIT, 100 % managed .NET 8 / 10, IOExtend; main author mahach666 = the same as RvtIO; repo created 2026-11-10; reads hierarchy, meshes, transforms, GUIDs, properties, viewpoints, clash, Timeliner; JSON export; IFC / GLB / OBJ export "frozen"; cannot write .nwd). NWD is LOSSIER than Revit's IFC (tessellated, flattened properties, no families / relationships; Navisworks has no IFC export); its value is the COORDINATION layer (federated model, clash, viewpoints, 4D tasks) | `prompts/NWD_PRIOR_ART.md` |
| Read fidelity | 93 % of elements by id, 98 % of bodies within 100 mm (set 1); family parameters 65 / 65 doors, 83 / 83 windows | MODELLER_MASTER §RVT-BRIDGE RESULT, §RVT-PARAM-CENSUS |
| Write: Mark / Comments | RvtIO through the instrument (`/v1/apply`), Modeller **Export ▸ Save back to Revit (trial)**; Revit 2026.1 opened it, Marks 6 / 6 read back after Revit's re-save; control-table cell `revit_opened` | bim-ootb #4062-#4065; §RVT-PARITY |
| Write: move / delete / retype | file level, public sample: Revit accepted wall move (box follows), column Location, delete (element-table row), retype. **Since 2026-12-18 in the instrument** (§RVT-ONE-APPLY): one `/v1/apply`, the Modeller Save back sends all four kinds; cells `two_reader_proven`: column + non-hosting wall move, door retype, column delete; Revit not asked about this writer's files (decision 11 withdrew the visit) | archive (VISIT 3, TUPLE WRITER), §RVT-PARITY RESULT W-RVT-MOVE / §RVT-FINAL-TEST |
| Decided NOT to build | the Revit bookkeeping prune (261-byte list entry); a faithful delete of referrer ids (count field not derivable from one sample); an "opened but partial" status | archive (TUPLE WRITER) |
| Licensed-user notice | one-time affirmation box (wording B) before any .rvt read or write, Viewer + Modeller, fails closed; W-RVT-AFFIRM 13 / 0 (bim-ootb #4067). Guide paragraph + languages beyond English NOT done | §RVT-AFFIRM below |
| Legal basis | Modeller guide section "Revit files (.rvt) — alpha, and the legal basis" DEPLOYED (US §102(b), §107, §1201(f), §117; contract and non-US stated as not settled); decision 6 boundary lines | decision 6 |
| IFC / SQLite → .rvt | concept study only (not scope, not film): 4 columns re-placed at IFC positions, 3 readers agree; template placement 0 / 19,892 for Civil Works | §RVT-EXPORT-STUDY below |
| 4D / 5D | no construction schedule or cost in 16 files → no ".rvt" rung (4D_MODEL_INTEGRITY §Q.69); 4D .rvt work is managed here (decision 2) | MODELLER_MASTER §RVT-4D5D-CENSUS |
| Films | Part VII "Inside Man" v1, Part VIII "Redemption" v1, REVIT REUSE v4 (accepted) | FILM_REVIT_LONG_MARCH, FILM_REVIT_REUSE |
**Next, ordered (offline unless marked; done this session: LargeRVT R1 big-file Modeller open + twin + progress, R2 convert once, NWD prior art):**
1. **NWD first rung — ✅ DONE 2026-12-18 (W-NWD-R1 PASS 10 / 0, bim-compiler #2025, `prompts/NWD_PRIOR_ART.md` RESULT §NWD-R1):** NwcIO v0.21.0 pinned, no network; a Navisworks-written NWC (IFC loader) keeps every item's IFC GlobalId; a .rvt → .nwc pair made with RvtIO.Nwc matches our reader 854 / 854 by ElementId + GlobalId, boxes within 0.5 mm; NwcIO exits 0 on a cut file (read its diagnostics). **Waiting on the owner's Navisworks-written .rvt + .nwd pair** (run `w_nwd_r1.py` with `NWD_THIRD=` / `NWD_RVT=`), then the owner picks overlay (b) or own building (a).
2. **Large .rvt, from LargeRVT §4 (offline):** (a) the Modeller tab peak 3.0–3.4 GB vs the Viewer's 1.4 GB on the same model: measure where its IFC import spends memory; (b) ✅ DONE 2026-12-18 (bim-ootb #4080, LargeRVT §4d): `A._openDbBytes` refuses a DB over 400 MB before the IndexedDB write, `§IMPORT_DB_TOO_LARGE_FOR_IDB`, W-IMPORT-IDB-GUARD 3 / 0 (R4, the machine-side DB, still to build); (c) R3: the instrument's long step is the reader's element-record RECOVERY (~112 s of 200 s on the 1.1 GB file, its own `§VAULT_PROGRESS`), not decompression; (d) ✅ MEASURED 2026-12-18, not switched (LargeRVT §4e: the lighter `read_own_defined` gives equal output but saves ~1.75 s, < 1 %; the cost is the shared record read); (e) a Viewer cache-hit timing (the cache witness ran in the Modeller only).
3. ~~OWNER / Windows, the one POC visit~~ WITHDRAWN 2026-12-18 (decision 11). The 'box follows Location' check and the Revit-side timing will not be taken.
4. ✅ DONE 2026-12-18 (§RVT-ONE-APPLY RESULT; bim-ootb #4086, bim-compiler #2026): one change-file vocabulary (v2: set_param / move / delete / retype), ONE apply path in the instrument 0.4.0 (RvtIO for parameters; move / retype / delete planned in Rust, written by `rvtmove` through RvtIO's public writer), the control table deciding (4 / 42 kinds now have an applicable cell); the Modeller Save back sends all four kinds.
5. Device story: a phone edit = a signed change file over the data relay, applied on the licensed desktop; more phone read layers (decision 10, next 3-4).
6. Release the local instrument (REDEMPTION GATE G1; it is now 0.3.0 with `/v1/convert-twin`, `/v1/identity`, `/v1/progress`; `rvt-vault-v0.2.0-rc.2` is the last PRE-release; promoting = owner call).
7. Affirmation box: the user-guide paragraph + other languages. Fold the USB adapter fixes (add-in for users' clouds stays PARKED).
8. ✅ DONE 2026-12-18: W-RVT-HANDBACK-UI's RED NO-INSTRUMENT now waits for the instrument's port to CLOSE (`§W_RVT_HANDBACK_PORT_CLOSED ms=`), 3 / 3 PASS. Cause of the earlier FAIL, read from its log: `hello` still answered after the fixed 800 ms, then `/v1/apply` met a dead instrument → `reason=instrument_unreachable` (the page was right; the witness raced).
9. **§RVT-READER-GAPS** (owner 2026-12-18: *"our reader still has gaps? Fix those too"*; spec below) — close the measured gaps in OUR layer (instrument / tab calling rvt-rs's existing public or `unstable-research` APIs, as `savedParameters` does), never by editing the pinned reader; **nothing upstream until sure** (owner: *"take note first … contribute later rather than mistaken"*). Sub-items (a)–(f) in the spec, each with its witness. OPEN.
10. **§RVT-4D-PHASES** (owner: *"4D too? study how they align to ours or we learn from it"*) — ✅ STUDIED 2026-12-18: one Revit phase per file on all 3 local files (8,309 / 1,824 / 754 elements carry it, 0 demolished), so phase-vs-schedule agreement is VACUOUS; nothing to learn until a multi-phase .rvt arrives. Result: bim-compiler `prompts/4D_MODEL_INTEGRITY.md` §Q.69R.12 (bim-compiler #2027).
11. **§RVT-TIMELINER** (owner 2026-12-18: *"Infer the Timeliner then. It is good to adopt and adapt as our motto is Data-First"*; spec below) — adopt Navisworks Timeliner's data model as an EXCHANGE, adapt our 4D to it: export our schedule as Timeliner exchange XML, round-trip it through NwcIO against the team .nwc and the public sample's .nwc, per-element state agreement. ✅ DONE 2026-12-18 (RESULT below: 100 % agreement on 6,672 + 42,768 + 42,768 element-dates).
12. **§RVT-DOOR-SWING** (owner: *"doors including swings that means it can even beef our 2D exporting or round trip"*) — STUDY then build: per door, Revit's header box minus the body box → swing side + radius; cross-check Revit's flip flags / width parameter; compare with our 2D door-arc drawer (find its owner, no second drawer); if better, Revit's data becomes the first rung (Revit → our inference → YELLOW), kept in the DB for 2D export + round trip. Witness: side agreement + radius error per door; RED a mirrored door flips the arc. OPEN.
13. **§RVT-RICH-DATA** (owner: *"all the frame sets u stated must have rich data further on including 2D"*) — one data set per slice (family / type parameters, phases, design options, worksets, placement constraints, views, SHEETS and schedules, lines / grids / levels, materials, preview image): what the file holds (counts on the 3 local files), what rvt-rs 0.29.0 exposes, what reaches the DB, the plan; carried into the Viewer's EXISTING tables through ONE reader route (tab wasm + instrument); 2D first (Revit's own views / sheets vs our 2D plan export, same level). Nothing upstream until sure. OPEN.
**Open owner calls:** ⛔ boxes-first on big files (LargeRVT §4f RESULT: the 1.1 GB file's headers hold ~89 × the model the reader builds; paint them all, or wait for the reader?) · promote rc.2 · flat contact ≤ 1 mm as a clash (G8h) · 5D slab quantity · posting the upstream RvtIO "replace record body" request (publishes to a third-party repo) · film follow-ups (figures from the USB probe, a legal pointer on the last card).
**Environment (do not rediscover):** bridge witnesses with `python3 -I`, except anything importing `rvt_pages` (numpy: plain `python3`); reader tools under strace from `RVT_BIN` (default `~/.cache/rvt_bridge/src/rvt-rs/target/release`); every RvtIO run through `scripts/rvt_bridge/rvtio_nonet.sh`; the instrument builds offline: `CARGO_TARGET_DIR=~/.cache/rvt_bridge/vault-target cargo build --offline --release` in `tools/rvt-vault` (the 0.2.0-rc pre-release binary for RED controls stays in `~/.cache/rvt_bridge/vault-target-rt/`); the big-file witnesses take the private file by env (`RVT_BIG=`, the path is in `~/.cache/rvt_bridge/runs/bigspeed/.file`), logs under `~/.cache/rvt_bridge/runs/{bigtwin_big3,cache_big}.log`; the wrapper `rvtio_nonet.sh` lives in bim-compiler `scripts/rvt_bridge/` (the shared bim-compiler checkout may be on another branch: `git archive origin/master scripts/rvt_bridge` into a scratch folder); dumps of the 1 GB team file take ~2-3 min (background); in a bim-ootb worktree `ln -s ~/bim-ootb/node_modules node_modules` for `scripts/gen_manifest.js` / `bump.js`; after a squash-merge start a fresh branch. USB stick (`UBUNTU 24_02`) holds the Windows results; decompressed streams of the public sample under `~/.cache/rvt_bridge/runs/v3/`.

## §RVT-RICH-DATA — ADVICE + INVENTORY 2026-12-18 (Next item 13; owner rule: *"IF any data where the IFC does not cater in its schema, do advise an extension overlay to correlate in the SQLite DB, but outside the IFC schema"*). Advice only: NO table is built beyond the existing conventions until the owner says so.
**Inventory (per data set; "—" = not yet measured, filled per slice; rvt-rs = 0.29.0 @ 4980cbe):**
| data set in the .rvt | measured so far | rvt-rs exposes | in our DB today | IFC4 can hold it? |
|---|---|---|---|---|
| Mark / Comments | saved values (public 6, 1.1 GB file 117) | `research::native_element_parameters` | ✅ pset `RvtSavedParameters` | yes: `IfcPropertySet` / `Pset_*Common` |
| family + type parameters (door / window sizes) | 65 / 65 doors, 83 / 83 windows read (set 1) | same reader, type level | ❌ | yes: type psets on `IfcDoorType` / `IfcWindowType`, `OverallWidth / Height` |
| door swing (hand / facing) | header box contains the swing (LargeRVT §4f probe) | flip fields to locate (§RVT-DOOR-SWING) | ❌ | partly: `IfcDoorType.OperationType` (SINGLE_SWING_LEFT …); a per-instance flip is not an attribute |
| phases (created / demolished) | 1 phase per file, 0 demolished (§Q.69R.12) | saved parameters -1012101 / -1012102 | ❌ | partly: `Pset_*Common.Status` (NEW / EXISTING / DEMOLISH); Revit's ordered phase list and phase filters: **none** |
| design options | — | to locate | ❌ | **none** |
| worksets | file flag only | metadata flags | identity only | **none** |
| placement constraints (base / top level, offsets, host) as RULES | host id read (`HOST_ID_PARAM`) | saved parameters | ❌ (only the placed result) | results yes (`IfcLocalPlacement`, `IfcRelFillsElement`); the rules: **none** |
| views, sheets, schedules (2D) | — | CLI `rvt-views`, `rvt-sheet`, `rvt-schedule` | ❌ | only as references (`IfcAnnotation`, `IfcDocumentReference`); the definitions (crop, filters, titleblock): **none** |
| model lines, grids, levels | lines 2,077 in the .nwc (2,075 deleted now); levels, grids read | levels yes, grids partial | storeys, `ifc_grid_axis` | yes: `IfcAnnotation` curves, `IfcGrid`, `IfcBuildingStorey` |
| materials with appearance | — | material records | colour only | yes: `IfcMaterial` + `IfcSurfaceStyle` |
| preview image | — | file streams | ❌ | **none** |
| family-parameter formulas | — | to locate | ❌ | **none** (IFC holds values, not formulas) |
| save-increment history | 3 numbers per ElemTable row | `elem_table` | ❌ | **none** |
**Existing extension conventions (searched 2026-12-18):** (1) `element_psets (guid, pset, name, value)` already carries non-IFC pset names in the Viewer DB (`RvtSavedParameters`, `NwcElement`, `Provenance`), twin `element_pset_native` in the Modeller; (2) `element_source_id (guid, tag)` = the Revit ElementId key (Modeller); (3) GlobalId-keyed side tables already hold non-IFC facts (`bim_element_status`, `element_box_offset`, `storey_walkable_raster`, the 4D `tasks` / `task_elements`); (4) file-level facts live in `project_metadata (key, value)`.
**Advice (one design, reusing (1)-(4)):**
- per-element facts with no IFC home (Revit phase, design option, workset, placement RULES, flip flags, formulas) → rows in the EXISTING `element_psets` under one reserved namespace `pset = 'Rvt.<Set>'` (`Rvt.Phase`, `Rvt.DesignOption`, `Rvt.Workset`, `Rvt.Constraint`, `Rvt.Flip`), with the `Provenance` rows already in use (`source=rvt`, `file_sha256`, `read_at`, `confidence`, YELLOW when partial); keyed by GlobalId, ElementId via `element_source_id` / `NwcElement`. No new table.
- file-level sets (ordered phases, worksets, design-option sets, save history, preview digest) → `project_metadata` keys `rvt.*` (JSON values) + `rvt.file_sha256`, `rvt.read_at`.
- only for LIST-shaped definitions that do not fit key / value (views, sheets, schedules) → ONE namespaced table family `rvt_x_<set>` (`id PRIMARY KEY, element_id, guid NULL, file_sha256, read_at, confidence, json`), never joined into or written over the IFC-derived tables, never exported as IFC entities. The one new thing; waits for the owner.
- export: the overlay is NOT written to IFC; carrying it as non-standard `Rvt_*` psets is an owner call.
- witness rule per slice: counts before / after vs an independent source (Revit's export, the Autodesk .nwc, or RvtIO) + RED: an overlay write leaves `elements_meta` / `element_transforms` byte-equal.
**DESIGN after decision 12 (2026-12-18; replaces the "Advice" bullets above where they differ; still NOT built — reported to the coordinator first):**
- **Prefix:** `BimOotb_` (one fixed prefix, not `Pset_` / `Qto_`). The DB pset name IS the IFC pset name, so the round trip is an identity, no mapping: `BimOotb_RvtPhase`, `BimOotb_RvtDesignOption`, `BimOotb_RvtWorkset`, `BimOotb_RvtConstraint` (base / top level by GlobalId + offsets), `BimOotb_RvtFlip` (hand / facing), `BimOotb_RvtFamilyParams` (type / instance values not in a standard pset), `BimOotb_RvtFormula` (formula text, its inputs by parameter name).
- **Store:** the EXISTING `element_psets (guid, pset, name, value)` (Viewer) / `element_pset_native` (Modeller) — no new table for per-element sets. Every set carries the same four provenance properties inside the pset: `Source` (`rvt` | `nwc`), `FileSha256`, `ReadAt`, `Confidence` (`read` | `partial` → YELLOW). ElementId as `ElementId` in the same pset (already the Tag in IFC).
- **File-level sets** (ordered phase list, worksets, design-option sets, save history): `project_metadata` keys `BimOotb_Rvt.*` in the DB, and in IFC one `IfcPropertySet` `BimOotb_RvtProject` on `IfcProject`.
- **List-shaped definitions** (views, sheets, schedules): still the ONE proposed new table family `rvt_x_<set>` (owner call (b)); in IFC, one pset per view / sheet on an `IfcAnnotation` or `IfcDocumentReference` is the candidate (to be measured when the 2D slice starts).
- **Writer / reader:** the existing IFC export (`viewer/ifc_export_shared.js`, the Modeller's `modeller/bonsai_ifc.js`) writes every `element_psets` row whose pset starts with `BimOotb_` as a plain `IfcPropertySet` + `IfcPropertySingleValue (IfcText)` and `IfcRelDefinesByProperties`; the existing IFC import already keeps named psets (it keeps `RvtSavedParameters` today) and is widened to keep `BimOotb_*`. Switch: `standardOnly` (default false) on the export. (Owners of both to be read before any code: no second writer.)
- **Witness W-RVT-OVERLAY-TRAVEL** (to write with the first slice): per set, overlay values in DB A → our IFC export → a fresh DB B through our own IFC import: B equals A (count per set, value equality); RED `standardOnly` → 0 `BimOotb_` psets in the file and in B; an external parse (web-ifc) of the exported file opens it with the same element count; RED-2 an overlay write leaves `elements_meta` / `element_transforms` byte-equal.
⛔ **Owner calls (after decision 12, c is ANSWERED: it travels, default on, standard-only switch):** (a) `element_psets` `Rvt.<Set>` + `project_metadata rvt.*` as the overlay (no new table)? (b) build `rvt_x_view / _sheet / _schedule` when the 2D slice needs them? (c) carry the overlay into exported IFC as `Rvt_*` psets, or never?

## §RVT-TIMELINER — SPEC 2026-12-18 (Next item 11). Written before code; RESULT appended below it.
**What Timeliner is, as NwcIO v0.21.0 models it (source read, pinned 421d248: `Model/TimeLiner/NwcTimeLinerTypes.cs`, `NwcTimeLinerXmlSerializer.cs`, CLI `--timeliner-xml|-csv|-msproject|-primavera`, `--link-timeliner`, `--timeliner-simulate`):** a schedule = a WBS tree of tasks `{id, name, type Construct | Demolish | Temporary, planned start / end, actual start / end?, planned / actual cost?, progress, selectionSet name?, attachedNodes[] (scene-node ids), children[]}`; the exchange file is `<exchange><tasks><task …><planned start end/><attachedNodes><node id/>…</attachedNodes><tasks>…</tasks></task>`. State of a node at date d (`GetNodeStateAt`): no task → Completed; any attached task with start ≤ d ≤ end → InProgress; all attached tasks ended → Completed; else NotStarted. The CLI's `--timeliner-simulate` prints only the active tasks, so per-node states are read through NwcIO's public API by a small witness harness (C#, run through `rvtio_nonet.sh`).
**Element key (measured):** NwcIO's scene-node `guid` (UUID form) compressed to the 22-character IFC form = the node's IfcGuid = OUR GlobalId (7,548 / 7,548 on the team .nwc; ids equal the IOScene element ids); the Revit ElementId rides along (§NWD-R2).
**Field map (ours ⇄ Timeliner), owners per bim-compiler `4D_MODEL_INTEGRITY.md` §I (never re-derived):** our task (`schedule_author.instantiateTemplate` grid; window = `remapSolveToTasks`) → a Timeliner PARENT task (`id`, `name` = phase · storey, type Construct, planned = the task window from `PROJECT_START + sDays/eDays`); each element's PLAYED window (`time_machine` `_tmTilePlayWithinTasks`, persisted as `play` by `scripts/cache_4d_run.js`) → a CHILD task with that element's node attached, planned = its played `[s, e]`. Not carried (the "adapt" list, counted in the RESULT): our dependencies (task_sequences; Timeliner exchange has no links), resources / crews / productivity, durations as numbers (Timeliner keeps dates), our frontier vs placed semantics at the exact end instant (Timeliner: `d ≤ end` is InProgress; ours: `end ≤ cursor` is placed). Timeliner holds what ours does not: Demolish / Temporary task types, actual dates, actual cost, progress.
**Writer:** ONE, beside the existing foreign-schedule writers: `viewer/foreign_schedule.js` `toTimelinerXML(tasks, opts)` (+ `parseTimelinerXML`, the reader as the schema authority, as for `toPMXML`). Input = our tasks + per-element windows + `opts.nodeOf(guid)`; elements without a node are counted (`§TIMELINER_WRITE_LOSSY`), never invented.
**Witness W-RVT-TIMELINER** (`viewer/tests/witness_rvt_timeliner.js`; private DB / .nwc by env path; counts only): T1 every task and element of the persisted run is written (or counted lossy), and our own `parseTimelinerXML` reads back the same ids and dates; T2 NwcIO reads the file (`NwcTimeLinerXmlSerializer.Load`) with the same task count and dates, and every attached node exists in the .nwc; T3 at N dates (inside the run, never on a window boundary), NwcIO's per-node state = ours (NotStarted / InProgress = frontier / Completed = placed) on 100 % of the elements both hold; RED-1 one element's window shifted by +2 days → T3 < 100 %; RED-2 one task's nodes dropped → those elements read Completed in NwcIO (no task) and T3 drops.

### RESULT §RVT-TIMELINER 2026-12-18 — W-RVT-TIMELINER `PASS judged=5 fail=0` on all three inputs (logs `~/.cache/rvt_bridge/runs/tl/`, counts only; the team XML stays there, private)
| input | run (persisted, `cache_4d_run.js`) | tasks / element tasks written | lossy (no node in the .nwc) | NwcIO load | T3 states agree | RED-1 shift | RED-2 drop |
|---|---|---|---|---|---|---|---|
| public sample + its RvtIO-made .nwc (§NWD-R1) | 834 elements, 40 tasks | 40 / 834 | 0 | 874 tasks, 0 missing nodes, 0 warnings, 0 sockets | **6,672 / 6,672** (834 × 8 dates) | 6,671 / 6,672 | 6,670 / 6,672 |
| team DB (8,694) + Autodesk's .nwc | 8,694 elements, 49 tasks | 49 / 5,346 | 3,348 (elements this .nwc does not hold) | 5,395 tasks, 0 missing, 0 warnings, 0 sockets | **42,768 / 42,768** (5,346 × 8) | 42,767 | 42,574 (761 dropped) |
| team DB + Autodesk's .nwd | same | 49 / 5,346 | 3,348 | same | **42,768 / 42,768** | 42,767 | 42,574 |
- **Inferred, adopted:** our schedule IS expressible as Timeliner exchange XML with no loss of WHEN: 1 parent task per our task (window) + 1 child task per element (its PLAYED window, the scrubber's instants), element attached by its scene node = our GlobalId. NwcIO's own simulation then shows every shared element in the same state as our Time Machine at every sampled date.
- **What ours carries that Timeliner's exchange cannot (the adapt list, ours → theirs):** task dependencies (the exchange has no links), resources / crews / productivity / install seconds, per-element timing INSIDE a task (only as child tasks: 5,346 children for 49 tasks on the team model — Timeliner users normally attach a whole set to one task), the 3,348 elements a given .nwc does not hold (they stay in our DB only).
- **What Timeliner carries that ours does not (theirs → ours):** task type Demolish / Temporary (ours is construct-only), actual start / end next to planned, planned / actual cost per task, progress %, selection / search sets as the attachment (by name) instead of node ids. Adapting any of these is a separate owner call; none is invented.
- **Not done:** MS Project XML from the same mapping (our `exportMSProject` already writes MSPDI from the task tree; MSPDI has no element attachment, so it is not the same mapping); a real Timeliner file from Navisworks (none exists yet: when one arrives, `parseTimelinerXML` + NwcIO read it the same way); the import direction into our DB (Timeliner → task_elements) is not built.
- **Built:** `viewer/foreign_schedule.js` `toTimelinerXML` / `parseTimelinerXML` (the one writer, beside `toPMXML` / `toXER`), `tools/nwd2db/tlsim/` (C# witness harness over NwcIO's public API, through `rvtio_nonet.sh`), `viewer/tests/witness_rvt_timeliner.js`.

## §RVT-READER-GAPS — SPEC 2026-12-18 (Next item 9). Written before code; RESULT appended below it.
**Rule:** our layer only (the instrument's Rust and the tab's wasm call rvt-rs's existing public / `unstable-research` functions); the pinned reader is never edited; any finding that belongs upstream is recorded HERE under "upstream-worthy, not posted" until the owner says so. Independent source for every witness: the Autodesk-written .nwc of the team file (ElementId + boxes, via `tools/nwd2db`) and Revit's own record-header boxes (LargeRVT §4f probe). Counts only for private files; whatever stays unread stays YELLOW.
| # | gap (measured) | what to try in OUR layer first | witness (before → after) |
|---|---|---|---|
| a | railing top rails: 64 on the team file are not elements (rvt-rs reads only `m_topRailHeight`, `research/native_stairs.rs`); recovered today only from the .nwc (supplement, §NWD-R2) | read the railing record's path + top-rail type from rvt-rs research decoders; if the path is the railing's own sketch, sweep the rail profile along it at `m_topRailHeight` | top rails as elements: 0 → N; each box within 0.10 m of the .nwc's top-rail box by ElementId |
| b | model lines: 2,077 in the .nwc, 2,075 of them deleted in the current .rvt (ElemTable), 2 live | measure first: the live count is 2; the Viewer schema has no line geometry (`component_geometries` = triangles) | live lines read = 2 of 2, or YELLOW "lines not drawn" |
| c | curtain-wall mullions (226) and panels (199) of the public file absent from the reader's IFC | find the rvt-rs research decoder for curtain grids; carry its output as elements | mullions / panels: 0 → N vs Revit's own IFC export of the public file |
| d | family parameters (frame / rail widths: 65 / 65 doors, 83 / 83 windows read on set 1, MODELLER_MASTER §RVT-PARAM-CENSUS) not in the DB | extend the saved-parameter pick (`rvt_saved_params.js` / `twin.rs` KEEP) to the measured family parameters, as psets | DB rows: 0 → N, each value = the reader's value |
| e | per-element phase not in the DB | measured 2026-12-18: ONE phase on every local file (§RVT-4D-PHASES) → carry it as a pset only if the owner wants it; no 4D use until a multi-phase file | — |
| f | the Viewer's yellow notes on the team file (walls / doors "shape is approximate", furniture "storey differs") | per ElementId, compare the .rvt DB box with the .nwc box (N3 of §NWD-R2: walls 245 / 642, columns 13 / 189 within 0.10 m — the .nwc is join-cleaned) and with Revit's header box; fix only what is ours | share within 0.10 m of Revit's header box, before → after |

## §RVT-ONE-APPLY — SPEC 2026-12-18 (Next item 4; decisions 5, 7, 9, 10, 11). Written before any code; RESULT appended below it.
**Issue it closes:** the change file (`modeller/rvt_delta.js`) speaks `set_param` / `move` / `delete`, but the instrument's `/v1/apply` writes only `set_param` (RvtIO); the move, delete and retype writers that Revit accepted at file level live as Python sandbox scripts (bim-compiler `scripts/rvt_bridge/w_rvt_move_learn.py --tuples`, `w_rvt_delete.py`, `w_rvt_retype.py`) that a Revit user does not have (no Python); `retype` is not in the vocabulary; **Save back to Revit** sends only Mark / Comments.
**1. Vocabulary (change file v2, engine-neutral; `bimootb.rvtdelta` version 1 → 2).** Kinds: `set_param` (unchanged), `move` (unchanged: `value {kind:'vector_m', dx, dy, dz}` metres, `expect.location_m` = bbox centre + georef offset, `tolerance_m`), `delete` (unchanged: `expect {exists:true, location_m}`), **`retype`** (new): `target {element_id, global_id, class, category}`, `value {kind:'type_id', type_id, name}` = a type that ALREADY EXISTS in the file (no creation, decision 10), `expect {type_id, name}` = the type the reader read at open. Modeller side: a Revit retype is ONE `GEOM_PARAM` row `{parent, path:'rvt.ELEM_TYPE_PARAM', value:<type ElementId>, expect:<type ElementId>}` (decision 3 of §RVT-ROUNDTRIP-TOUR: no new op kind; the fold drops `rvt.*` rows, so the Modeller's own type system, `GEOM_RETYPE {typeRef}` over its `GEOM_TYPE` rows, is not touched); the control-table cell for it is `GEOM_RETYPE`. The type list offered is what the reader's IFC already carries (`IfcRelDefinesByType` → the type object's Tag = Revit type ElementId, measured 2026-12-18 on the public file: 132 / 132 doors, 256 / 256 columns, 360 / 360 walls related; door type Tags 17333 / 17331 / 23756 = rvt-rs `ELEM_TYPE_PARAM` values), limited to types used by an element of the same IFC class (the writer's own guard). `validate` covers all four kinds; a v1 file stays readable by the instrument.
**2. ONE apply path (`/v1/apply`, `tools/rvt-vault/src/apply.rs` + `src/geom.rs`).** Each op is dispatched by kind: `set_param` → RvtIO `edit-parameters` (as today) · `move` → the tuple writer · `retype` → the type-id body write · `delete` → the element-table row delete. Order: set_param batch first, then move, retype, delete, each op its OWN rewrite of the current file (chained), so every result row is attributable and a refusal leaves the earlier ops standing.
**WHERE THE WRITERS RUN (decided, one line):** the PLANNING (which bytes of which record change) is ported to Rust inside the instrument, over the same pinned rvt-rs (0.29.0 @ 4980cbe) the Python witnesses judged with, and the CONTAINER WRITE (deflate, Adler-32, page seals, verify-after-write) stays with RvtIO's PUBLIC `RvtWriter.Rewrite` through `rvtmove` (.NET, bundled beside RvtIO.Cli in `rvtio/`, RvtIO pinned 14db78c, no fork, run through `rvtio_nonet.sh` in the lane and with the instrument's self-enforced no-diagnostics env in the release) — **reason:** users have no Python; rvt-rs is already compiled into the instrument (no second reader), while RvtIO's record framing is `internal` (not public API), so planning on the .NET side would be a third framing implementation. `rvtmove`'s source moves to bim-ootb `tools/rvt-vault/rvtmove/` (one copy; bim-compiler keeps a pointer) and the release workflow publishes it beside RvtIO.Cli.
**One implementation per writer:** after the port, the Python scripts no longer write: `w_rvt_move_learn.py --tuples`, `w_rvt_delete.py`, `w_rvt_retype.py` call the shipped writer (`rvt-vault --apply-file DELTA.json SRC.rvt OUT.rvt RESULT.json`, the same `apply()` as the HTTP route) and keep only their JUDGE checks (L3-L6, D2-D3, T2-T4), whose expectations they compute themselves (a second implementation as the checker, decision 1). The group-learning move (`w_rvt_move_learn.py` without `--tuples`) and `w_rvt_move.py` stay research tools, never shipped. **Port proof (golden file):** the shipped move of column 20391 by (6, 1.5, 0.5) ft on `original_resaved.rvt` (Revit 2026's re-save of the public sample) must reproduce the POC bundle's `02_one_column_20391_tuples.rvt` BYTE FOR BYTE (SHA-256 `6691c2b9…`, the Python writer's output, re-made 2026-12-18); delete and retype likewise equal the Python output on the same input.
**Guards (same as today, plus the geometry ones):** SHA-256 of the body = `source.sha256` (else every op refused, nothing written) · a workshared or cloud-flagged file (`rvt::metadata`: `workshared`, `single_user_cloud_model`) is refused for move / retype / delete before any write (decision 7; set_param keeps RvtIO's own refusal) · GlobalId cross-check: the source's scaffold IFC (the same export as `/v1/convert`) must give the op's `element_id` the op's `global_id` (else `global_id_mismatch`) · expect checks: move = the element's header-box centre (ft → m) within `tolerance_m` of `expect.location_m` (else `expect_mismatch:location`); retype = the current type id = `expect.type_id` (else `expect_mismatch:type`); delete = the element is in `Global/ElemTable` · writer refusals carried as the reason, never skipped: move `ambiguous_offset`, `no_<axis>_coordinate_copies`, `records_in_different_partitions`, `records_not_found`; retype `new_type_is_not_a_type_of_that_class`, `old_type_id_not_found_in_the_body`; delete `elemtable_layout`, `not_in_elemtable`, `hosted_by_target:<n>` · units: `vector_m` → feet (`/0.3048`) in the instrument (the ARCHITECTURE NOTE: conversion in the wiring, not in the writer) · writes a COPY in a private temp folder removed before answering; the source bytes are never written · result file: one row per op `{i, kind, element_id, status: applied|refused, reason, writer: rvtio|rvt-vault/tuple|rvt-vault/elemtable|rvt-vault/type}` + `output_sha256` + the `not_applied_here` list passed through.
**3. Control table (DATA only, decision 9).** New engine name `rvt-vault` (the instrument's own planner + RvtIO's container writer); the existing `engine: rvtio` GEOM_MOVE / GEOM_DELETE rows stay `engine_refuses` (true: RvtIO alone has no move / delete). `RvtDelta.build` asks the table with engine `rvtio` for `set_param` and `rvt-vault` for move / delete / retype when the caller says `engine: 'rvt-vault'`. New cells, status from the ladder: `two_reader_proven` only for (op, class) pairs whose own reopen witness (W-RVT-APPLY, below) passes on the public file, evidence = witness + date + file SHA; every other (op, class) stays `untested` and lands in `not_applied_here` with its reason (correct behaviour, not a gap). Revit's visit-3 results are cited as a NOTE where the shipped writer reproduces the visited file's bytes; they do not lift a cell (only a feedback record does, §RVT-PARITY §4).
**4. Modeller (Save back for all four kinds).** `rvt_params.js`: the Properties "Revit" block gains a Type row (a select over the types of the same IFC class read from the opened IFC; Set = the one `GEOM_PARAM rvt.ELEM_TYPE_PARAM` row); Save back builds the change file with engine `rvt-vault` (move, delete, set_param, retype), sends it, and the result panel shows ONE row per op (green applied, YELLOW refused + reason) plus one YELLOW row per `not_applied_here` entry. Nothing else in the Modeller changes.
**5. Witnesses (each names its issue; each has a RED that must FAIL; INCONCLUSIVE when nothing was judged).**
| witness | issue | checks | RED |
|---|---|---|---|
| W-RVTDELTA-MAKE (extended) | can the change file name a retype exactly, and does the table gate it? | D18 RETYPE: one `rvt.ELEM_TYPE_PARAM` row → ONE `retype` op, value = the target type id, expect = the reader's; two rows → the latest; set back to expect → no op · D19 ENGINE-PER-KIND: engine `rvt-vault` asks `rvtio` for set_param and `rvt-vault` for the rest · D6 validate = [] on v2 | RED-D: validate rejects a retype without `value.type_id` |
| W-RVT-APPLY (bim-compiler `w_rvt_apply.py`, extended) | does `/v1/apply` write move / delete / retype end to end, and nothing else? | per kind on the PUBLIC file: applied row; reopen with rvt-rs AND RvtIO (`save-as --check` + `--inspect`): the op's effect read back (move: header box = old + d and every planned copy moved; delete: id gone from rvt-rs, element count − 1; retype: rvt-rs `ELEM_TYPE_PARAM` and RvtIO `TypeId` = new); every other element's parameters unchanged; source SHA before = after; zero sockets (strace); GOLDEN: shipped move = `6691c2b9…` | wrong `source.sha256` → all refused, no bytes; a retype to a type of another class → refused with the reason; a move with a wrong `expect.location_m` → `expect_mismatch` |
| W-RVT-HANDBACK-UI (extended) | does the button send all four kinds and show each op's row? | H1: Mark + column move + door retype + delete in ONE Save back → 4 rows, each `applied` or YELLOW with the table's / writer's reason, DOM = rows; H2 bytes = output_sha256 | RED NO-TABLE, RED NO-INSTRUMENT (unchanged) |
| W-RVT-REOPEN-style readback | is the handed-back file whole? | the downloaded `.edited.rvt` passes the format gate and rvt-rs reads it | — |
Keep-greens re-run: W-RVT-AFFIRM, W-RVT-PROP-EDIT, W-RVT-CAPABILITY, W-RVT-BIG-TWIN B4 (public parity), W-RVT-HANDBACK-UI.
**Not built (decided earlier, archive TUPLE WRITER block; do not reopen):** the Revit bookkeeping prune, the faithful referrer delete, an "opened but partial" status, element creation (decision 10).

### RESULT §RVT-ONE-APPLY 2026-12-18 — ONE apply path for set_param / move / retype / delete; instrument 0.4.0; Save back sends all four kinds (logs `~/.cache/rvt_bridge/runs/oneapply/`; public sample only; `revit=not_opened`)
**Port proof (golden, one implementation):** the Rust planner (`tools/rvt-vault/src/geom.rs`) + `rvtmove` reproduce the Python writers' output BYTE FOR BYTE on every case tried: column 20391 (6, 1.5, 0.5) ft on Revit 2026's re-save = POC bundle `02_…` `6691c2b9…`; the four chained column moves = POC bundle `01_…` `36390790…`; on the public file column 20381 move `e5070cae…`, column 20395 delete `ada00598…`, door 20810 retype `6a4ee479…` = the Python `--build-only` files. The release-style `rvtmove` (ProjectReference publish, self-contained) gives the same `6691c2b9…`. The Python scripts now write ONLY through `rvt_shipped.py` → `rvt-vault --apply-file` and keep their judges.
**Witness verdicts:**
- W-RVT-APPLY (bim-compiler `w_rvt_apply.py`, nonet mode): `§RVT_APPLY_VERDICT judged=18 fail=0 verdict=GREEN` — A1/A2/B/C/D unchanged-green; G0 GOLDEN; G1 column move, G1b wall move (a wall hosting nothing), G2 door retype, G3 column delete — each applied and then judged by its own script reopening with rvt-rs AND RvtIO (format gate incl. `save-as --check`; move: every planned copy + header box = old + d, RvtIO `--inspect` box moved by d; retype: rvt-rs `ELEM_TYPE_PARAM` and RvtIO `TypeId` = 17331; delete: id gone, 1056 → 1055, RvtIO ElemTable 26425 → 26424; 0 other elements changed); G4 all four kinds in one change file (chained, gate PASS, ONLY 20810 / 20898 changed, ONLY 20395 gone); REDs G5 expect 1 m off → `expect_mismatch:location`, G6 door → column type → `new_type_is_not_a_type_of_that_class`, G7 forged GlobalId → `global_id_mismatch`, G8 delete a hosting wall → `hosted_by_target:3`, G9 move a hosting wall → `hosts_others:3`; S source SHA unchanged; F no temp left. E CLOUD INCONCLUSIVE (no cloud file given this run). N (traced no-network, direct mode) NOT re-run this session.
- The judges' own REDs (the unedited file judged as if written): `§RVT_ML_RED PASS` (L4 False), `§RVT_RT_RED PASS` (old type read), `§RVT_DEL_RED PASS` (element still there).
- W-RVTDELTA-MAKE: `PASS_WITH_INCONCLUSIVE fail=0 inconclusive=1` (D7 as before) with new D18 RETYPE, D19 ENGINE-PER-KIND, D20 SEED-DELETE, RED-D; a mutated builder (retype ignored, retype check off) FAILS D18 / D19 / RED-D.
- W-RVT-HANDBACK-UI: `§W_RVT_HANDBACK_VERDICT PASS fail=0` — H1 four kinds sent, applied = Mark 20898, wall 20847 move, door 20810 type; YELLOW = wall 20897 move (writer: `hosts_others:1`, its window) and door 20813 delete (table: `capability:untested`); H2 bytes; H3 REOPEN gate PASS + rvt-rs reads type 17331; RED NO-TABLE, RED NO-INSTRUMENT.
- Keep-greens: W-RVT-CAPABILITY PASS 12 / 0 (`§RVT_PARITY engine=rvt-vault+rvtio kinds_with_an_applicable_cell=4/42`, was 1/42), W-RVT-AFFIRM PASS 13 / 0, W-RVT-PROP-EDIT PASS, W-RVT-BIG-TWIN B4 + B4b + B3-RED PASS (B1-B6 INCONCLUSIVE: no 1 GB file given). Rust unit tests 4 / 4.
**Defects found and fixed on the way (each by its own log):** (1) the channel-trace parser was one field off (every record went to the guessed channel, RvtIO said "edited twice"): fixed + unit test. (2) The Modeller's service worker answered `/v1/hello` cache-first, so a STOPPED instrument looked alive (RED NO-INSTRUMENT said `instrument_unreachable`): hello is now `cache:'no-store'` in the Modeller AND the Viewer (`viewer/rvt_open.js`, same latent defect). (3) The Modeller's Delete is SOFT (the opened element's seed row is undone, no `GEOM_DELETE` row): the change file never saw a delete; `rvt_delta.js` now maps an undone seed of the opened model to `delete`, and Save back passes the undone rows. (4) Columns of the public file are NOT Modeller features (features: 360 walls, 132 doors, 80 slabs, 6 windows; columns are reader-only) — so column move / delete are proven at `/v1/apply` level only; the UI witness uses a wall move and a door delete.
**Added to the vocabulary while building:** `vector_ft` beside `vector_m` (Revit's own unit, for change files not made by the Modeller); a move guard `hosts_others` (the writer moves ONE element: a wall with doors would leave them behind).
**Control table (data only):** new `engine: rvt-vault` cells, revit_release 2024: GEOM_MOVE × IfcColumn `two_reader_proven`, GEOM_MOVE × IfcWall|IfcWallStandardCase (hosting nothing) `two_reader_proven`, GEOM_RETYPE × IfcDoor `two_reader_proven`, GEOM_DELETE × IfcColumn `two_reader_proven`; plus `untested` catch-all rows for each kind on `rvt-vault` (every other class / release lands in `not_applied_here` with that note). The `engine: rvtio` move / delete rows stay `engine_refuses` (true of RvtIO alone).
**Not measured / not done:** the traced no-network run N with the geometry ops (direct mode under strace) and E CLOUD with geometry ops (needs a cloud / workshared file by env); the release workflow's new `rvtmove` publish step runs only on a tag (the same publish was trialled locally against a copy of RvtIO); Revit's verdict on any file this writer makes (decision 11: no visit); delete / retype / move on classes other than the four cells.

## §RVT-BIG-TWIN — SPEC 2026-12-18 (owner: *"see how it is able to handle 1g+ rvt files sizes and if it is coordinating with an SQLite DB twin"*). Written before any code; RESULT appended below it.
**What the code says today (read 2026-12-18, bim-ootb @98e227b2):**
- Viewer: a .rvt over 100 MB goes to the local instrument when it answers (`viewer/rvt_open.js` `_openRvtFiles`); measured once, 1.1 GB in 108 s, instrument peak 7.2 GB, tab 1.4 GB, IFC parity EQUAL (`~/.cache/rvt_bridge/runs/witness_rvt_vault_B.log`).
  But that route logs `§RVT_SAVED_PARAMS skipped reason=helper_route`: the opened SQLite DB gets the ElementId tags but NOT the Revit Mark / Comments (pset `RvtSavedParameters`), and the page gets NO file identity (Revit release, document GUID, save counter, workshared / cloud flags).
- Modeller: `modeller/rvt_params.js` `open()` refuses any file over 167,362,560 B (`reason=size`) and has no instrument route at all. It keeps the whole file as an ArrayBuffer (`source.bytes`) for Save back.
- So at 1 GB the twin is broken in three places: no route in the Modeller, no saved parameters (the edit panel would show "—" and every `expect` would be null), no identity (Save back cannot tell a workshared / cloud file before sending 1 GB).
**The twin, named (what must agree):** the .rvt file (SHA-256) · the opened SQLite building DB (`element_source_id.tag` = Revit ElementId, `element_pset_native` pset `RvtSavedParameters`) · the Modeller op-log (signed `GEOM_PARAM rvt.*` rows, `expect` = the reader's value) · the change file (`rvt_delta.js`, keyed by ElementId, `source.sha256`) · the instrument's apply (refuses a body whose SHA-256 is not `source.sha256`).
**Build (decided here, one line each):**
1. Instrument: new `POST /v1/convert-twin`. ONE open of the bytes: identity (`rvt::metadata::read_metadata_from`), IFC (unchanged scaffold export), the ElementIds of the IFC (same rule as `rvt_saved_params.js tagsOf`: a rooted entity whose 7th argument is a whole-number Tag), their saved Mark / Comments (`rvt::research::native_element_parameters::read`, the same reader call the tab's `savedParameters` makes), SHA-256 of the bytes. Answer = 4-byte length + JSON `{elements, release_read, asked, meta, source_sha256, diag}` + the IFC text. `/v1/convert` stays as it is. Crate version 0.1.0 -> 0.3.0 (`/v1/hello` then tells an instrument with the twin route from the 0.2.0-rc.2 pre-release, which still says 0.1.0). `§VAULT_TWIN bytes= secs= asked= mark= comments= sha256= workshared= cloud=`.
2. Page: `rvt_saved_params.js` gains `viaHelper(file, url)` = that call + the EXISTING `pick` + `inject` (no second injector). The Viewer's helper route and the Modeller both call it (one implementation); a 404 from an older instrument falls back to `/v1/convert` and logs `skipped reason=old_instrument`.
3. Modeller `open()`: <= 100 MB the tab (as today); > 100 MB the instrument if it answers; else the tab up to the browser limit; above it refuse with the owner's line. On the instrument route `source.bytes` is the picked File (disk-backed, never copied into the tab) and `source.sha256` is the instrument's. `§RVT_OPEN_ROUTE app=modeller via=`.
**Where large-file handling is documented (checked 2026-12-18, so the two do not drift):** the general "big model in one tab" limits (sql.js DB whole in the 4 GB wasm32 heap, heap ≈ 0.17 GB per million vertices, range-request streaming `viewer/lib/httpvfs.js` for URL-served DBs, the missing OPFS-paged VFS for local / imported DBs, no eviction) are owned by `docs/BrowserScaleBenchmark.md` §SCALE + THRESHOLD (public page). This section owns only the .rvt side: what reaches the DB from a big .rvt and whether the twin agrees. The "instrument writes the Viewer DB on the machine and serves geometry by range requests" step (MODELLER_MASTER §RVT-VAULT-HELPER, Stage 2) was SPECIFIED, NEVER BUILT; it becomes needed only if a converted DB itself outgrows the tab (B6 logs the DB size to decide).
**Witness W-RVT-BIG-TWIN** (bim-ootb `modeller/tests/witness_rvt_big_twin.js`; private files by env path only, counts only in git; headless Chromium, no GPU; INCONCLUSIVE when no file is given). Issue it names: *does a 1 GB+ .rvt reach the Modeller, and do the file, the SQLite DB, the op-log and the change file still agree?*
| # | Check | RED that must FAIL |
|---|---|---|
| B1 | 1 GB+ file, instrument up: Modeller opens it, `via=helper`, DB built | instrument down: refused `reason=size`, no byte read |
| B2 | `source.sha256` = the file's SHA-256 computed by the witness (Node, streamed) | — |
| B3 | DB `element_source_id` rows > 0; `RvtSavedParameters` rows in the DB = the instrument's mark + comments counts; > 0 or INCONCLUSIVE | old instrument route (`/v1/convert`): 0 rows |
| B4 | parity on a file the tab can read: the instrument's `byTag` and `meta` = the tab route's, field for field; instrument `asked` = JS `tagsOf` distinct count | — |
| B5 | edit one Mark (one `GEOM_PARAM` row, `expect` = the DB value) -> Save back -> change file element_id = the DB tag; the instrument's per-op answer is logged; source file SHA-256 before = after | — |
| B6 | cost lines: tab peak RSS, instrument peak RSS, seconds for open and for Save back, opened DB size in MB (PERF BUDGET) | — |
Owner rules that apply: the only 1 GB+ file on this machine is in the team's set 2 (cloud / workshared, decision 7): its write is EXPECTED to be refused by RvtIO, which is the honest end of the chain for it; no cloud is touched; counts only.

### RESULT §RVT-BIG-TWIN 2026-12-18 — W-RVT-BIG-TWIN PASS 10 / 0 (B1-B6 + P1 progress); the numbers and their reading are in `prompts/LargeRVT.md` §2 item 6 (not copied here). Built: instrument 0.3.0 (`/v1/convert-twin`, `/v1/progress`), `rvt_saved_params.js` `viaHelper` + `watch`, Modeller instrument route. Next: R2 (convert once, key = SHA-256), spec in LargeRVT §4b.

## ▶ REDEMPTION GATE (owner 2026-12-16: "Fix gaps for that whole process to happen first") — the film Part VIII "Redemption" waits on all of these
Spec of the film: FILM_REVIT_LONG_MARCH §PART VIII "REDEMPTION". The chain, on the PUBLIC file only (`2024_Core_Interior.rvt`, magnetar-io MIT),
each link spec → RED → build → witness → PR; measured detail goes to MODELLER_MASTER §RVT-ROUNDTRIP-TOUR (new, the builder writes it).
Audit 2026-12-16 (coordinator, code read): the Viewer opens .rvt (`viewer/rvt_open.js`, behind `?rvt=1`; vault `tools/rvt-vault`); the Modeller
has NO .rvt code of its own; `modeller/rvt_delta.js` v1 maps only `move` / `delete` (RvtIO writes neither); nothing applies a change file;
no menu; the instrument is not released; RvtIO is not delivered to users.
| # | link | gap (measured / read) | witness (name) |
|---|---|---|---|
| G1 | install locally | `tools/rvt-vault` has no release: build Win / macOS / Linux binaries from a tag (CI), SHA-256, README + the Vault dialog link it; RvtIO published self-contained beside it (pinned 14db78c, licences in NOTICE) | W-RVT-RELEASE: CI artifacts + checksums; the downloaded Linux build opens the public .rvt (W-RVT-VAULT) **✅ 2026-12-16** W-RVT-RELEASE `verdict=GREEN` on pre-release `rvt-vault-v0.2.0-rc.2` (bim-ootb #4054; the owner promotes it); G1b (Windows/macOS enforcement) named, not built |
| G2 | Revit open | `?rvt=1` is off by default; measure what the live https page gets when it calls 127.0.0.1:47800 (Chrome / Edge Private Network Access), then flip on | W-RVT-OPEN with the flag removed; the measured browser answer logged **✅ 2026-12-16** W-RVT-OPEN `verdict=PASS` with no flag; kill switch `?rvt=0` / `rvt_off=1`; measured: Chrome 147 needs the loopback permission (bim-ootb #4055) |
| G3 | model change | no way to set a text parameter (Mark / Comments) on an element in the app: add it as an op on the op-log (reuse an existing op kind if one fits, else one new kind, spec first), shown in the properties panel | W-RVT-PROP-EDIT: the op is logged, survives reload, undo restores **✅ 2026-12-16** W-RVT-PROP-EDIT `verdict=PASS fail=0` (bim-ootb #4053) |
| G4 | change file | `rvt_delta.js` gains `set_param` (text): element by ElementId (IFC Tag) + category, cross-checked by the GlobalId both readers compute (§RVT-READER-COMPARE); parameter by RvtIO's built-in name (`ALL_MODEL_MARK`, `ALL_MODEL_INSTANCE_COMMENTS`); move / delete stay `not_applied_here` (`rvtio_unsupported`) | W-RVTDELTA-MAKE extended (set_param cases + RED) **✅ 2026-12-16** D12–D15 + D9b PASS, `§W_RVTDELTA_VERDICT PASS_WITH_INCONCLUSIVE fail=0` (D7 as before; bim-ootb #4053) |
| G5 | save back | the instrument gains an APPLY step: change file → RvtIO `edit-parameters` on a COPY saved BESIDE the source (folder rule measured 2026-12-16) → result file per op (applied / refused + RvtIO's reason); no network (the §RVTIO-NONET contract), refuses cloud | W-RVT-APPLY = W-RVT-WRITE-NUM's five checks on the public window edit (RvtIO check, our pages, diff = only the planned element, value read back, rvt-rs: nothing else moved) **✅ 2026-12-16** W-RVT-APPLY `judged=7 fail=0 verdict=GREEN` incl. `§RVT_WNUM_VERDICT … verdict=GREEN` + cloud-file refusal (bim-ootb #4053) |
| G6 | the menu | "Save back to Revit" in the app: makes the change file, calls the instrument, shows the result per op; YELLOW lines for every op not applied | W-RVT-HANDBACK-UI: data-level (the result rows), never a screenshot **✅ 2026-12-16** W-RVT-HANDBACK-UI `verdict=PASS fail=0` (bim-ootb #4053) |
| G7 | reopen on Viewer | the written .rvt reopens through the same Open door; the window's new Mark is read back by OUR reader (rvt-rs path) and shown in its properties | W-RVT-REOPEN: the value in the reopened DB equals the edit **✅ 2026-12-16** W-RVT-REOPEN `judged=5 fail=0 verdict=PASS` (+ one team file, counts only; bim-ootb #4053) |
| G8 | the tour on an .rvt-opened building | 2D plan, modelling snips, ERP dashboard, 4D / 5D HTML export, measure, clash, share link, hands-free walk on mobile: each run once on the .rvt-opened public building with its EXISTING witness; any that fails on an .rvt-sourced DB becomes its own fix row here | one `§` line per feature, `§RVT_TOUR feature=… verdict=…` |
| G8a | 2D plan, GF preset (audit 2026-12-16, observed) | on the public building the 'GF' preset picks 'Level 4 - Wall Layouts 2' (door-aware sort: most doors wins); 'Level 1' holds 1 door. Smallest fix: lowest storey with >= 1 door (`viewer/grid_overlay.js` §GRID_STOREY) | a plan-preset witness on the opened DB — ✅ FIXED 2026-12-16 (bim-ootb #4058, auto-merge; RED→GREEN in MODELLER_MASTER §RVT-TOUR FIXES) |
| G8b | 2D elevations (audit, not .rvt-specific) | Front / Back / Left / Right log `edges=0` on both .rvt buildings and on Duplex (`viewer/grid_overlay.js` §GRID_VIEW contours=elevation): the 2D collage cannot show elevations | a witness that counts elevation edges > 0 — ✅ FIXED 2026-12-16 (bim-ootb #4057, auto-merge; RED→GREEN in MODELLER_MASTER §RVT-TOUR FIXES) |
| G8c | clash witness blind on a big structure file (INCONCLUSIVE) | oracle judged 0 of 2,936 pairs (geometry hash not in `A.meshCache`): fix in `viewer/tests/witness_clash_mesh_narrowphase.js`: load geometry by hash from `component_geometries` | the same witness, oracle judged > 0 — ✅ FIXED 2026-12-16 (bim-ootb #4059, auto-merge; RED→GREEN in MODELLER_MASTER §RVT-TOUR FIXES) |
| G8d | Modeller witness blind on a structure file (INCONCLUSIVE) | `modeller/tests/witness_ifc_reopen_ride.js` needs a door-hosting wall; a structure file has none: fall back to any wall (move + undo does not depend on fills) | the same witness, F1-F4 judged on the structure file — ✅ FIXED 2026-12-16 (bim-ootb #4059, auto-merge; RED→GREEN in MODELLER_MASTER §RVT-TOUR FIXES) |
| G8e | measure witness thin | `viewer/tests/witness_measure_item.js` reaches 1 of 400 candidates on the public 15-storey building (aims from above): aim from outside at mid-height or hide the others | judged >= 10 on the public building — ✅ FIXED 2026-12-16 (bim-ootb #4059, auto-merge; RED→GREEN in MODELLER_MASTER §RVT-TOUR FIXES) |
| G8f | export-menu witness, one line | `viewer/tests/witness_viewer_export_menu.js` E8 reads the file name with `\S+`: a building name with a space fails a correct export; match `file=(.+?\.xlsx)` | E8 green on "X - S" — ✅ FIXED 2026-12-16 (bim-ootb #4059, auto-merge; RED→GREEN in MODELLER_MASTER §RVT-TOUR FIXES) |
| G8g | voice-guided "walk there" has no rooms on an .rvt-opened (any IFC-opened) building | `common/room_graph.js` (~l.323) reads `spatial_structure`, the Viewer's IFC import writes `ifc_spaces` only (116 rooms in the public DB): fall back to `ifc_spaces` | `viewer/tests/probe_walk_there.js` on the public DB gets a route of >= 3 doors — ✅ FIXED 2026-12-16 (bim-ootb #4056, auto-merge; RED→GREEN in MODELLER_MASTER §RVT-TOUR FIXES) |
| G8g2 | walk-there exits on an IFC-opened building (from G8g fix) | the IFC import does not build `storey_walkable_raster`, so no entrance door exists for "walk there" until `scripts/build_storey_walkable_raster.js` is run on the DB (it now works on an IFC-opened DB); fix: build it in the import worker or lazily on first Go there | `probe_walk_there.js` (`PWT_MIN_DOORS=1`) on an IFC-opened building with no raster step — ✅ FIXED 2026-12-16 (bim-ootb #4060: one builder in `common/storey_raster_build.js`, built on the first Go there; probe_walk_there RED 45 no-route → 25 routes, 9 judged; public .rvt stays INCONCLUSIVE by its data: no outside door) |
| G8g3 | walk-there start door (found by the G8g2 run) | on the IFC-opened Duplex `probe_walk_there` P1b fails about half of identical runs: the walk starts at a different exit door than the route's entrance (two exit candidates, two code paths: `entranceRoute` vs the walk start); P4 / P5 are N/A below 3 doors | `probe_walk_there.js` P1b stable over 10 runs |
| G8h | clash OBB stage clears real mesh intersections (from G8c fix; not .rvt-specific) | Duplex 10 of 528, public .rvt 2 of 339, structure file 8 of 2,936 pairs: verdict CLEAR / OBB_SEPARATING_AXIS where the mesh oracle says penetrate (witness I3 now FAILS honestly) | `witness_clash_mesh_narrowphase.js` I3 — ROOT CAUSE 2026-12-16: not a module bug. All 20 pairs are flat or sub-mm contacts (OBB depth <= 1 mm = the documented touch policy, `clash_narrow.js` TOUCH_EPS l.37); the oracle and the module mesh stage share the segment-length rule that calls a flat contact a hit (S7b RED, l.335). DESIGN CALL (⛔ owner, MEP_CLASH_REVEAL_MOVIE §MESH_OVERLAP_DEPTH): is a flat contact a clash? Not changed; counts before = after. Smallest fix if "no": plane-distance touch rule in `enumerateContact` + the oracle |
| G9 | the fixture | record the public file's source + licence beside it (MIT, magnetar-io), its SHA-256, and the measured writable classes | the fixture README; `§RVT_FIXTURE sha256=…` **✅ 2026-12-16** `§RVT_FIXTURE … verdict=MATCH` (RED one byte → MISMATCH), bim-compiler #1977 |
| G10 | **a REAL cloud model, "prove locally, replay in the cloud"** (owner 2026-12-16: *"You may use on a real rvt such as Jebel's"* → *"We can write local copy to prove further versatility?"* → *"Yes that's the idea, if it means Revit can open it back as local copy and update its cloud version later. That's the user security step. Code it's technicalities on concept first."*) | CONCEPT below; Windows + Revit needed for steps 1, 3, 4 | W-RVT-LOCALCOPY (concept rows a–e below) |
Order: G9 → G3 → G4 → G5 → G6 → G7 (the round trip, one builder) ‖ G8 (the tour audit, a second builder) → G1 → G2 (release, then the flip) → G10 (on the .NET partition, with Revit).

### G10 CONCEPT — "prove locally, replay in the cloud" (written 2026-12-16 before any code)
**Measured first (the Jebel set, PJAM, name-released; files never in git):** all 7 .rvt are CLOUD models (RvtIO `save-as --check`: refused,
`cloud-model`) and WORKSHARED ones (BasicFileInfo `Model is singleUserCloudModel = False`, a central model path on Autodesk Docs, worksets).
**Consequence, stated plainly:** a Revit *Detach* breaks the link to the central model, so an edited local copy can NEVER be synchronised back
into the cloud version (not by Revit, not by us). "Update its cloud version later" therefore means: the SAME CHANGE replayed inside the user's
cloud session, by the user. The change file was made engine-neutral for exactly this (decision 5).
**The flow (who does what):**
1. **User, in Revit (their security step):** open the cloud model → Detach from Central → Save As a standalone local .rvt. Our tools never
   touch the cloud, never hold its credentials.
2. **Our app:** open the local copy (Viewer, the instrument for big files) → change → "Save back to Revit" → RvtIO writes a NEW copy beside it
   (G5), plus `<model>.rvtdelta.json` (the change file) and `<model>.rvtdelta.result.json` (per op: applied / refused + reason). Two readers
   prove it (W-RVT-WRITE-NUM's five checks).
3. **User, in Revit:** open the edited local copy, review it. Trust is earned here, on a copy, before anything reaches the cloud.
4. **User, in Revit, on the cloud model:** replay the SAME change file → Synchronise with Central as usual. The replay tool is the Revit add-in
   (`RvtDelta.Core`, compiles, bim-ootb branch `feat/rvtdelta-addin-core`): it runs inside the user's own licensed Revit at the user's command,
   with the EXACT-ID-ONLY rules of §RVT-ROUNDTRIP-B (B2 / B2a: refuse on a file-identity mismatch, skip an op whose target or expected value
   differs, never "find something similar", result file per op). **The add-in stays PARKED until the owner says so** (decision 4); this concept
   is the case that would un-park it: we still never touch the cloud, the user does, in Revit.
**Unknowns, MEASURED on the .NET partition with Revit, never assumed (W-RVT-LOCALCOPY a–e):**
a. Revit opens the RvtIO-edited DETACHED copy without errors or audit warnings, and shows the written value (the real-Revit proof the
   Linux checks cannot give).  b. Detach keeps every element's identity: UniqueId (and ElementId) of a sample of elements are equal in the
   cloud model and in the detached copy — the replay keys on them.  c. The add-in replays the change file on the cloud model: every op
   `applied`, the values equal the local copy's.  d. Sync with Central succeeds and a second user (or a fresh open) sees the value.
e. RED cases: a change file made from another model → refused whole (file identity); a target edited by someone else since the copy (expect ≠
   current) → that op skipped, reported. Until (a)–(e) are green the film says only what is proven: the refusal on the cloud file, the round
   trip on a local copy.

**Next, in order (each: spec → RED → build → witness → PR):**
1. **Part VIII gate, "A Bridge Too Far"** (FILM_REVIT_LONG_MARCH SERIES ROADMAP):
   a. the family-parameter rung in `modeller/family_flex.js`: a .rvt-opened door resizes from its REAL frame / rail widths (top of the
      ladder: author's parameters → sibling sizes → shape bands → convention → YELLOW); witness against the sibling type's own mesh;
   b. **PARTLY OPEN 2026-12-16 (MODELLER_MASTER §RVT-WRITE-NUMERIC RESULT + CORRECTION).** The first "0 of 136" was partly our setup
      (output in another folder). Fair re-sweep, output beside the source: **3 of 36 text edits accepted**; W-RVT-WRITE-NUM **GREEN** on one
      (RvtIO check, 183 / 183 pages, diff = only the planned element, value read back, rvt-rs: nothing moved). Still out of RvtIO's scope here:
      every wall HEIGHT (0 / 110), unverified classes, and elements stored several times ("more than one project record"). Owner said
      "Proceed" with route (1) upstream; a PR was judged not welcome yet (issue first per their CONTRIBUTING); the issue is POSTED with the
      owner's yes: **IOExtend/RvtIO#452** (follow-up to their #32). Watch it; a PR only once the maintainer agrees on the approach. *Earlier owner question, kept for the record:* with RvtIO writing nothing on our files
      today, which route carries the hand-back: (1) wait for / contribute RvtIO fixes upstream on the .NET partition (⚑ note in §MIGRATION),
      (2) extend our own page code (it already wrote one text value) to numbers, or (3) un-park the Revit add-in for these local files?
      *Original item:* **numeric parameter write-back through RvtIO** (decision 1): the change file's `set_param` ops → one RvtIO `SetParameters` batch on a
      COPY; proof = our checking re-open (pages, members, reader diff = only the planned elements) + RvtIO `--check`; idempotency: applying
      the same file again must refuse or change nothing (measure how RvtIO's save moves BasicFileInfo's increment first). The change-file
      writer gains `set_param` (map a Modeller `GEOM_PARAM` path to the Revit parameter id the .rvt itself names; no guessed names);
   c. the Modeller menu "Hand back to Revit" once (b) is green.
2. **Release the local instrument** (Windows / macOS / Linux binaries from a tag, SHA-256, README + the Vault dialog link the release); measure
   what each browser shows when the live https page calls 127.0.0.1:47800; then flip `?rvt=1` on by default (owner said "Proceed").
   **Windows (owner 2026-12-16: "Will our code runs on their windows machines?"):** by design yes (the Viewer / Modeller and the in-tab reader
   run in Chrome / Edge; the instrument builds for Windows; RvtIO is .NET, Windows is its home platform), but NOTHING is tested on Windows yet
   (the in-tab read was measured in Chromium on Linux; the instrument is built and witnessed on Linux only; RvtIO only ran here). The witness:
   a GitHub Actions `windows-latest` job builds the instrument and a self-contained RvtIO, opens a PUBLIC MIT .rvt (magnetar-io) in the
   instrument and in Chrome (W-RVT-OPEN / W-RVT-VAULT), writes one value with RvtIO into a copy and runs our checks on it. No private file goes
   to CI. The owner's Windows partition is the optional real-machine check afterwards.
3. **Upstream report to rvt-rs** (Discussion #982 asks for diagnostics; counts only, never a building or a value): ~~GlobalId off on 91 MEP
   segments~~ (DROPPED 2026-12-16: RvtIO computes the same GlobalIds, the difference is Revit's exporter, §RVT-READER-COMPARE); built-in Width / Height type parameters not exported; formulas not read; `rvt-elements` prints
   `m_constraintLevelIds` as its length only.
4. **4D, owned here (decision 2):** (a) a building-DB frame / scale gate: the referee found the pipeline accepts a DB whose placements disagree
   with its own .rvt without complaint (§Q.69), spec it with an IFC-only witness (decision 3); (b) the open referee questions (§Q.69: 53
   columns / beams with no elected support left undecided; cross-file duplicates such as one column drawn in two disciplines); (c) only if a
   measurement shows gain on a held-out building: a ".rvt" rung.
5. **A public film fixture** with a stated licence (the two MIT magnetar-io files are single-phase and nearly empty of 5D; Autodesk's samples
   have unclear terms: not for a film until the download page's own terms are read).

6. **Audit 2026-12-16 — related items that were not on this list:**
   a. **RvtIO as a second READER:** its full JSON names every parameter and its IFC export has a Revit-like profile; measure it against rvt-rs
      on the Modeller NO-GO classes (beam / member / conduit type names, hosted-family storeys) and on `m_constraintLevelIds` (rvt-rs prints only
      its length). If it closes them, the Modeller "Open .rvt" verdict may change. The browser keeps rvt-rs (WASM); RvtIO runs on this machine.
   b. **"Add types from a file"** (⛔ in SPEC_PALETTE_LIBRARY §3a): RvtIO reads and edits .rfa families: a candidate source for the user's own
      library (Part X gate).
   c. `docs/RvtWriteBack.md` says the engine is "an open decision": update it to decision 1 (and re-publish through the safe deploy).
   d. Film Part VIII storyboard: the crew now WRITES (RvtIO) and we CHECK; the comparison map's ".rvt write back" row and the gap chart's
      "Exchange with Revit" row name the engine when that work lands.
   e. Housekeeping: prune the clean, pushed `/tmp/wt-*` worktrees of this lane (`wt-rvt-extra`, `wt-rvtdelta`, `wt-4dref`, `wt-film-p7`) once
      their PRs are merged and nobody is inside them.

7. **Added 2026-12-16 (owner "Yes"):**
   a. ✅ **DONE 2026-12-16 (witness: MODELLER_MASTER §RVT-READER-COMPARE).** RvtIO matches 9,840 / 10,005 by GlobalId (rvt-rs 9,330), reads
      the valves / conduits / duct segments rvt-rs misses, type VALUE right on 9,827 (family prefix missing, recoverable from its own IFC on 9,824;
      Revit-exact 3), but writes IFC2X3, no storey for furniture (0 / 132) and peaks 3.4–9.3 GB (rvt-rs 0.3–1.1). The 91 "GlobalId off"
      segments: RvtIO gives the SAME GlobalIds → exporter-side, not an rvt-rs bug. Change file for RvtIO: ElementId + category, cross-checked by
      the GlobalId both readers compute. **Still open from this item:** column / wall level spans and `m_constraintLevelIds` (not measured
      yet), and the per-class "best reader" with a composed "Family:Type" scored to EXACT before the Open .rvt verdict moves.
      *Original item:* **Reader comparison on set 1** (before Part VIII's write-back): rvt-rs vs RvtIO, both against Revit's own IFC as the oracle — element
      ids, GlobalIds (rvt-rs's are off on 91 MEP segments), type names (the Modeller NO-GO classes: beams, members, conduits), storeys of hosted
      families, column / wall level spans. It decides how the change file names an element for RvtIO (B2a's GlobalId check was defined for the
      Revit add-in's `ExportUtils.GetExportId`) and whether the Modeller "Open .rvt" verdict changes.
   b. ✅ **DONE 2026-12-16 (witness W-RVTIO-NONET GREEN 4 / 4, §RVTIO-NONET below):** `scripts/rvt_bridge/rvtio_nonet.sh`.
      *Original item:* **The no-network wrapper for RvtIO:** every run goes through one script that sets `DOTNET_EnableDiagnostics=0` (no local socket either),
      runs under `strace -e trace=network`, logs a `§RVTIO_NONET` line (socket / connect count) and refuses to report success unless it is 0;
      plus the UPDATE RULE: before moving the RvtIO pin, re-read its source for network / process / native calls and its package licences
      (2026-12-16 baseline @14db78c: MIT; deps BouncyCastle MIT, SharpZipLib MIT, IOScene MIT, OpenMcdf MPL-2.0; no network code; 3 / 3
      traced runs: 0 inet sockets, 1 AF_UNIX diagnostics socket).
   c. ~~The add-in for cloud / workshared models~~ PARKED (decision 4, owner: do not touch the user's cloud).
   d. **Delivering the write step to users:** RvtIO runs on THIS machine today. The natural carrier is the local instrument users already
      install for big files (`tools/rvt-vault`), with RvtIO published self-contained (no separate .NET install), behind the same no-network
      wrapper (7b). Spec first: size per platform, how the page hands it the change file over 127.0.0.1, and the result file it returns.

**Open owner decisions:** Part VII v1 notes after viewing; none open on 1b (RvtIO#452 posted 2026-12-16).

**Standing note (owner 2026-12-16):** once on the .NET partition, contribute improvements UPSTREAM to RvtIO / rvt-rs, see
§MIGRATION ⚑ UPSTREAM CONTRIBUTIONS.

## §RVT-PARITY — SPEC 2026-12-16: full read + full write-back as a DENOMINATOR, with Revit feedback as DATA (owner decisions 8 + 9). Written before any code.
**Issue it closes:** "write-back works" has been claimed on one window's Mark. The Modeller logs ~40 kinds of edit (`GEOM_MOVE`, `GEOM_DELETE`, `GEOM_INSERT`,
`GEOM_PARAM`, `GEOM_ROTATE`, `GEOM_SCALE`, `GEOM_TYPE`, `GEOM_RETYPE`, `GEOM_LEVEL`, `GEOM_WALL`, `GEOM_SLAB`, … counted from `modeller/*.js` string literals
2026-12-16, a rough count: the authoritative list is the op registry the census reads); write-back reaches ONE (text parameters on ~3 classes). Parity is
stated as **X of N (edit kind × element class)** cells, N from the registry, never from a hand-picked example (the AD-LAYER LAW's rule, applied here).
### 1. Three layers, one direction of dependency (this is decision 9)
| layer | knows | never knows | files |
|---|---|---|---|
| ENGINES (mechanism) | how to write bytes: RvtIO (params), our page writer (`rvt_pages.py`), later a record writer; the add-in stays parked | whether an edit is *allowed* | `tools/rvt-vault` apply step, `scripts/rvt_bridge/` |
| CONTROL TABLE (policy, DATA) | for each cell: what has been PROVEN and by whom | how any engine works | `modeller/rvt_write_capability.json` (bim-ootb; one copy, read by the page AND the instrument) |
| CONSUMERS (UI, change-file builder, witnesses) | read the table and obey it | what any engine does | `modeller/rvt_delta.js`, the "Save back to Revit" menu, W-RVT-CAPABILITY |
**Rule:** feedback (Revit's, the BIM colleague's, a new RvtIO release) edits a ROW; if acting on it needs a code change, the layering is wrong: fix the layering,
not the code path. An engine returns facts per op; only the table decides whether an op is attempted.
### 2. The control table
One row per cell `(op_kind, element_class, revit_release, engine)`: `{status, evidence[], note, since}`. Status ladder (each rung needs its evidence, a witness
cannot claim a rung above its reach):
`untested` < `engine_refuses` (engine said no, its reason kept) < `two_reader_proven` (TODAY = W-RVT-WRITE-NUM's five checks: L1 + L3 + value read back; L2 and L4 are not built, so they do not count yet: when they land they are added as a stricter rung between this one and `revit_opened`, by editing the ladder in the table, §RESULT) < `revit_opened` (a person opened it in Revit:
record, see §4) ; side rung `revit_refused` (opened with a warning / repair / refusal): DEMOTES the cell below `two_reader_proven` until a new proof.
Header: `min_status_to_apply` (default `two_reader_proven`; the owner can raise it to `revit_opened` by editing one value), `engine_pins`, `schema_version`.
Consumers: an op whose cell is below the threshold goes to `not_applied_here` with reason `capability:<status>` and the row's `note` (YELLOW line in the UI);
a cell absent from the table = `untested` AND the witness says INCONCLUSIVE (a registry kind with no row is a hole, not a pass).
**Seed rows (all measured, no new claim):** `set_param Mark/Comments × Window` public file = `two_reader_proven` (§RVT-ROUNDTRIP-TOUR, W-RVT-APPLY GREEN);
Door / Wall / Furniture on the public file = `engine_refuses` (RvtIO's reasons); wall height = `engine_refuses` (0 of 110); `move`, `delete`, `insert` =
`engine_refuses` (`rvtio_unsupported`); everything else `untested`.
### 3. The proof ladder with NO Revit (decision 8) — what each rung can and cannot say
| rung | check | witness owner | says |
|---|---|---|---|
| L1 container | pages / seals / streams valid, RvtIO `save-as --check` | `w_rvt_pages_verify.py`, `rvtio_nonet.sh` | the file is well-formed |
| L2 record | re-decode of the written record equals what was written; every other record byte-equal | to build (one decoder per class: the READ side) | the write did what was planned |
| L3 element diff | rvt-rs element read: ONLY the planned elements differ (1 of 1,056 on the window case, 2026-12-16, key `parameter_id` / `source_element_id`) | W-RVT-WRITE-NUM (c, e) | nothing else moved |
| L4 IFC delta | IFC of source vs IFC of edited, two readers (rvt-ifc, RvtIO): only the planned entities' property / placement differ | to build | the edit shows in the interchange view |
| L5 decode oracle | our reader vs REVIT'S OWN IFC EXPORT of the source, per class (set 1 has both: §RVT-READER-COMPARE) | exists, per-class table | the class is read right BEFORE we trust a write of it |
| L6 Revit | a person opens the written file | feedback record, §4 | the ONLY rung that says Revit accepts it |
L1–L5 prove consistency between our implementations and Revit's own earlier output. **None of them proves Revit accepts the file; every result line says `revit=not_opened`.**
Fidelity measure (L4 / L5): per class, the share of elements whose GlobalId-matched properties are equal, reported with the denominator; INCONCLUSIVE when the class is empty.
### 4. Feedback intake (decision 9: data in, no code)
`modeller/rvt_feedback/<date>_<who>.json`, fields the checklist already asks for: `file_sha256`, `revit_release`, `opened_ok`, `dialog_text`, `mark_seen`,
`audit_messages`, `saveas_ok`, `notes`. A small script (`rvt_feedback_apply.py`) validates it against the table (the sha256 must belong to a written file
the table cites) and moves the cell's status: `opened_ok` true and no dialog → `revit_opened`; any warning / repair / refusal → `revit_refused` with the
text in `evidence`. It edits the table only. RED cases: a sha256 the table never cited → refused; a feedback that claims `opened_ok` with a non-empty `dialog_text` → refused as contradictory.
### 5. The READ side is the same pattern
`modeller/rvt_read_fidelity.json`: per class, the L5 measured fidelity and the verdict (`reads_right` / `partial` / `no_go`), from the existing comparison; the Modeller
"Open .rvt" and the writer both consult it (a class that reads `no_go` is never a write target). Updating it after a new reader release = re-running the measurement, not editing code.
### RESULT step 1 (2026-12-16) — W-RVT-CAPABILITY GREEN (bim-ootb #4062: `modeller/rvt_write_capability.json`, `modeller/rvt_capability.js`, `modeller/tests/witness_rvt_capability.js`)
`§W_RVT_CAPABILITY_VERDICT judged=12 fail=0 inconclusive=0 edit_kinds=42 revit=not_opened verdict=PASS` (log `~/.cache/rvt_bridge/runs/cap/witness.log`). The denominator is read from the
Modeller's own registries (history `OP_TYPES` 31, kernel `_WORKER_OPS` 20, fold cases 13) PLUS a literal scan of `modeller/*.js` (3 kinds named by none of them: `STR_REANCHOR`, `STR_RESPAN`,
`STR_SIGNAL`: a registry gap, now rows). **The number this lane reports from now on: `§RVT_PARITY kinds_with_an_applicable_cell=1/42`** (GEOM_PARAM on window Mark / Comments and wall Comments;
3 kinds `engine_refuses`: move, delete, insert through RvtIO; 38 `untested`). RED, in-process (R1–R5) and end to end on the real table (dropping GEOM_ROTATE + stripping one proof's evidence → exit 1,
`FAIL K3 holes=GEOM_ROTATE`, `FAIL K4`). Not yet wired into any consumer (step 2), so no behaviour changed.
### RESULT step 2 (2026-12-16) — consumers obey the table (bim-ootb #4063; +55 / −22, the `engine === 'rvtio'` filter deleted)
`RvtDelta.build` takes an injected `o.capability(q)`; a refused op is listed under `not_applied_here` with the table's `reason` (`capability:<status>`) and `note`. No table = no gate (the writer on its own, so the
add-in route's witnesses stay valid). The Modeller menu loads `rvt_capability.js` + `rvt_write_capability.json` and **fails closed**: no table, no write (`no_capability_table`).
Witnesses (logs `~/.cache/rvt_bridge/runs/cap/`): W-RVTDELTA-MAKE D13 gate, **D16 FEEDBACK-IS-DATA** (same builder and ops, ONE row moved to `revit_refused` → the set_param is listed `capability:revit_refused`), D17 no-table-no-gate;
W-RVT-HANDBACK-UI H1 / H2 PASS on the live Modeller + the instrument (the written file's sha256 `67c806a19af3…` is IDENTICAL to the file shared on 2026-12-16: RvtIO's write is deterministic), new RED NO-TABLE
(table unreadable → files 2→2, reason `no_capability_table`); W-RVT-CAPABILITY, W-RVT-PROP-EDIT, W-MANIFEST-ROUNDTRIP, W-PROOF-MAP PASS. `revit=not_opened`. Side finding: the Modeller's CI manifest
check wants every lazy module AND its JSON asset in `modeller/modules.json` with its owner spec (`prompts/RVT_LANE.md`), `?v=` = first 8 hex of the file's SHA-256 (`node scripts/bump.js`).
### RESULT step 3 (2026-12-16) — feedback is a record, W-RVT-FEEDBACK GREEN (bim-ootb #4064)
`§W_RVT_FEEDBACK_VERDICT judged=18 fail=0 verdict=PASS` (synthetic answers; `revit=not_opened`). **Refinement of §4:** the record's `dialog_kind` is one of `none|upgrade|warning|repair|error` (a newer Revit's *upgrade
prompt* is normal and is NOT a warning), `dialog_text` is the evidence, `mark_seen` is required when `opened_ok`. Rules: clean (opened, kind none/upgrade, no audit messages, Save As ok, Mark seen = Mark written)
→ the cited cell `revit_opened`; opened with warning / repair, audit messages, failed Save As, or the OLD value seen → `revit_refused`; refused outright (`contradictory` / `incomplete` / `schema` /
`unknown_file` / `cell_not_proven` / `already_applied`) → the table is left byte-equal. Only rows whose evidence cites the file's sha256 can move. **Tomorrow's procedure (no code change):** write the colleague's answers
as `modeller/rvt_feedback/<date>_bim_colleague.json` (reporter = a role, never a name) and run `node scripts/rvt_feedback_apply.js <record> --write` in bim-ootb; dry run first (the default). The shared test file is
cited by the Window Mark / 2024 cell (`file_sha256 67c806a19af3…`, expect Mark `W-01`, original `93`).
### FIRST L2 MEASUREMENT (2026-12-17, public 2024 file, counts only; probe was ad hoc: the witness is still to build) — what "track back in" really needs
- **The fixed element-record HEADER is invertible today.** rvt-rs documents the layout (`src/research/partition_element_records.rs`: ElementId `+0x00`, flags `+0x08`, category `+0x12`, container `+0x32`,
  placement kind `+0x42`, class tag `+0x4a`, bbox marker `+0x50`, bbox 6 × f64 `+0x58`; header = 0x88 = 136 bytes, every record the same length). Parse by those offsets and re-encode: **970 / 970 byte-equal**
  (86 elements have no record range: types / materials). Id, category and class tag equal the reader's decode on all of them.
- **But the reader's decoded `fields` are a PROJECTION, not the bytes.** `m_locationX/Y`, `m_bboxWidth/Depth` equal the header bbox's centre / extent on only **791 / 970** (X, Z and width only; with Y and depth: 568 / 970, corrected in the RESULT below): for the other 179 (walls and columns) the
  reader refines them from further structures (plan profiles, joins, cuts; `element_record_decoded`), and `m_source_*`, the cut-loop / filler-opening fields are computed, not stored. So an L2 over the decoder's
  OUTPUT can never be byte-exact; L2 must be defined on the raw layout, one structure at a time.
- **Consequence for a MOVE (hypothesis, to be measured by H2, not assumed):** editing the header bbox alone would not move a wall or column as Revit sees it, because the true placement / profile live in other
  structures the reader reads for those classes. What Revit changes on a real move is exactly what the increment-history study (§6 step 4) has to show first.
- **What a Revit verdict changes (owner question 2026-12-17):** OK → the Window Mark row becomes `revit_opened`; it licenses building the next write class on the same container layer and any public wording
  "opened in Revit". NOT OK → the row becomes `revit_refused` (written at no threshold), Revit's own text says which layer it objects to, and new write classes wait. Read-only work (L2, H1 / H2) does not.
### RESULT W-RVT-L2-HEADER (2026-12-17) — the first L2 witness: `scripts/rvt_bridge/w_rvt_l2_header.py FILE.rvt [OUTDIR]` (the reader tools run under strace; any socket = FAIL)
Judged on the RAW inflated stream bytes, per record: L2a encode-from-values equals the original documented bytes · L2b the layout equals the reader's id / category / class tag · L2c a bbox patch changes exactly the 48 bbox
bytes and re-parses · L2d coverage stated · RED: an encoder with a wrong offset is caught on every record. **Three files, all `PASS`, `revit=not_opened`, network_syscalls=0:**
| file | release marker | records judged | L2a | L2b (id equal / id sentinel / OTHER · category · class tag) | L2c | RED caught | reader location = header box |
|---|---|---|---|---|---|---|---|
| public Core Interior | 2024 | 970 | 970 | 970 / 0 / 0 · 970 · 970 | 970 | 970 | 568 (402 refined from other structures) |
| set 1 architecture (Revit 2025) | 2025 | 1,434 | 1,434 | 450 / 984 / 0 · 1,434 · 1,434 | 1,434 | 1,434 | 1,126 (308 refined) |
| set 1 structure (Revit 2025) | 2025 | 2,645 | 2,645 | 2,091 / 554 / 0 · 2,645 · 2,645 | 2,645 | 2,645 | 2,645 (0 refined) |
**Documented bytes: 86 of 136 per header; the other 50 are OPAQUE, kept verbatim, never claimed understood.** Findings the witness made (it first FAILED on the 2025 files, as it must when the layout is wrong):
1. **The record's own id slot holds the sentinel `0xffffffff` on 984 / 1,434 (architecture) and 554 / 2,645 (structure) 2025 records.** ~~The reader then takes the id from `Global/ElemTable`~~ **CORRECTED 2026-12-17 (rvt-rs source + W-RVT-L2-CHAIN L2f, 984 / 984 and 554 / 554): these are SECOND-PROLOGUE frames nested INSIDE another element's record; their id is the ENCLOSING record's id (the ElemTable only validates it).**  2. The offsets of the 2024 layout hold for 2025 (only the marker changes).
3. **Correction:** the first ad-hoc measurement said the reader's location equals the header box on 791 / 970; that checked X / Z / width only. With Y and depth it is **568 / 970** on the public file.
4. A patch of the header bbox is LOCAL (only its 48 bytes change) on every record: whether Revit then treats the element as moved is the H2 question, not answered here.
### RESULT W-RVT-H1-COPIES (2026-12-17) — Revit's own before / after pairs, header level: `scripts/rvt_bridge/w_rvt_h1_copies.py FILE.rvt [OUTDIR]` (counts only; reader tools under strace, 0 network syscalls)
Method: scan every inflated partition stream for the release's bbox marker, parse the 136-byte header (W-RVT-L2-HEADER's layout), group by header ElementId. **Valid only because the scan finds ALL of the reader's own records
(970 / 970, 1,434 / 1,434, 2,645 / 2,645) and a scan with another release's marker finds none (RED).** Records whose id slot is the sentinel (id in `Global/ElemTable`) cannot be grouped: counted, not judged.
| file | headers found (reader decoded) | elements with > 1 copy (copies) | id-sentinel, not grouped | pairs: header identical / differs | bbox changes: translation / resize | translations by distance |
|---|---|---|---|---|---|---|
| public (2024, one save) | 17,157 (970) | 1,269 (2,557) | 0 | 853 / 435 | 7 / 390 | all < 1 mm |
| set 1 architecture (2025) | 35,005 (1,434) | 1,161 (2,613) | 2,469 | 1,088 / 364 | 20 / 113 | 13 < 1 mm, 3 < 10 cm, 4 < 1 m |
| set 1 structure (2025) | 15,287 (2,645) | 2,621 (5,788) | 2,255 | 2,915 / 252 | 12 / 169 | 2 < 1 mm, 1 < 10 cm, 6 < 1 m, 3 >= 1 m |
**What it says (header level only; each point is a measured count, the reading is marked):**
1. **Every duplicate pair sits in DIFFERENT partition streams; same-stream duplicates: 0 in all three files.** The "increments" are across streams, and Revit's order of two copies is NOT known from the header, so
   no pair is called "older / newer". (RvtIO's "more than one project record" is this: 1,161 and 2,621 elements.)
2. **Most pairs have an IDENTICAL header** (75 % / 75 % / 92 %): an edit that leaves the header alone changed the body after it (parameters, reference lists): a parameter write does not touch the header.
3. **A header bbox change is usually a RESIZE, not a move**: pure translations are 7 / 20 / 12 against 390 / 113 / 169 resizes; sub-millimetre resizes (208 of 390 on the public file, one save) look like recomputation
   noise, not user edits. So a "move" is RARE in this evidence and its body-level signature is not yet seen.
4. **When the header bbox changes, the other header fields mostly stay the same** (e.g. structure: 10 of 12 translations change nothing else; flags change in the rest). The word at `+0x08` changes on its own in
   223 / 70 pairs: ~~a per-save state~~ **CORRECTED 2026-12-17: for a frame that starts a record it IS the record SIZE (W-RVT-L2-CHAIN L2e, 970 / 970 + 450 + 2,091): those pairs are an edit that made the record's body longer or shorter.**
5. **Limit, stated:** the header is only the first 136 bytes. Where Revit keeps an element's PLACEMENT and PROFILE (the reader refines walls / columns from them) is the body after the header; H2 at BODY level is the
   next measurement, and the ElemTable inversion (ids for the 2,469 / 2,255 sentinel records) is the prerequisite for seeing all the history. **No move write is justified by header evidence.**
### RESULT W-RVT-L2-CHAIN (2026-12-17) — the second L2 structure: the record CHAIN. `scripts/rvt_bridge/w_rvt_l2_chain.py FILE.rvt [OUTDIR]`; three files PASS, `revit=not_opened`, 0 network syscalls
Structure (rvt-rs `partition_record_chain`; measured, not assumed): a partition opens with element records back to back: **16-byte header [u64 ElementId, u32 SIZE, u16 release constant, 2 opaque] + body + 16-byte trailer
[8 opaque, u32 flags (0 or 0x01000000), u32 size ECHO]**; what follows the chain is loaded families' own documents. The chain covers 6.0 MB of 124 MB (public), 10.0 MB of 652 MB (architecture), 17.7 MB of 444 MB (structure).
| file | chain records | L2e size word = record size, id equal | L2f sentinel frame id = enclosing record id | L2g header + trailer encode equal (wrong-offset RED caught) | L2h resize simulation (RED: forgot echo breaks the walk) |
|---|---|---|---|---|---|
| public Core Interior | 21,797 | 970 / 970 | 0 / 0 | 21,797 / 21,797 (21,797) | 330 / 330 (165 / 165) |
| set 1 architecture | 50,289 | 450 / 450 | 984 / 984 | 50,289 / 50,289 (50,289) | 2,256 / 2,256 (1,128 / 1,128) |
| set 1 structure | 85,366 | 2,091 / 2,091 | 554 / 554 | 85,366 / 85,366 (85,366) | 5,472 / 5,472 (2,736 / 2,736) |
**What this changes (measured):** (1) the `+0x08` word of a record-starting frame is the record SIZE, so the earlier "flags" label and the "per-save state" reading in H1 were wrong (corrected inline above);
(2) a frame with the sentinel id is nested in an element's record and takes the ENCLOSING record's id, not the ElemTable's (corrected inline above); (3) the **in-stream arithmetic of a length-changing write is proven**:
grow or shrink any record's body, update the size word and the trailer echo, and the re-walked chain has the same records, ids and order, every other record byte-equal (shifted), the same end; forgetting the echo is caught
(the walk stops). **Scope, stated: this is inside ONE inflated stream. It does NOT prove the layers above:** the compressed members, the page seals and checksums of the stored stream (our page code handles these for a
same-length write), and any table that holds a record's OFFSET (the document increment table, Global tables): whether a length change survives those is the NEXT measurement, and only Revit can say it opens.
### RESULT W-RVT-OFFSET-REFS (2026-12-17) — does any other stream store a record's OFFSET? `scripts/rvt_bridge/w_rvt_offset_refs.py FILE.rvt [OUTDIR]`; three files, all `PASS`, `revit=not_opened`, 0 network syscalls
Question: a length change moves every later record of a partition; a stream that stores a record offset would go stale. Method: for each non-partition stream (Global/*, Formats/Latest, Contents), the number of DISTINCT u32 values equal to a
chain-record start offset (starts >= 300,000), against the same count for the starts shifted by +3, +16, -5 (a measured chance, not an assumed one). RED: a planted table of 200 true starts is flagged REFERENCES (200 hits vs controls 0 to 17),
200 non-starts are not. **Result: 8 / 8 streams CLEAN on the public file (24,925 starts), the architecture file (41,447) and the structure file (71,984): no u32 reference to a record start above chance.**
*A false positive caught and fixed on the way:* the first version counted occurrences and flagged the architecture file's `Global/DocumentIncrementTable` (178 hits, controls <= 23); all 178 were ONE value, 5,767,237 = the UTF-16 text "EX"
repeated in every entry, equal to a single record start by coincidence. The witness now counts distinct values; the lesson is recorded here because a repeated constant looks exactly like a table.
**Scope, stated:** u32-aligned absolute values only; NOT u64, unaligned, relative or compressed-coordinate offsets. "CLEAN" = no reference found, not "none exists".
### AD-HOC MEASUREMENT (not yet a witness) — the layer BELOW the chain: how a partition is stored (public file, `Partitions/46` and `/48`, page layer valid)
A stored partition = a 44-byte header + gzip members, each member followed by a 32-byte header of the next. In every member measured (695 / 695 and 139 / 139) the header word four from the end equals that member's own
**compressed length + 8**; the neighbouring words (518, 492, ... a count-like word; 122,664, ... a size-like word, both unexplained) and the constants 101 and 0 are not yet understood. **Each member inflates to ~128 KiB and the member boundaries are NOT
record boundaries (42 of 694 land on a record start): the chain is one continuous byte stream cut into windows.** Consequence (measured structure, not yet proven by a write): a length-changing edit in a record must (a) update the record's size word and
trailer echo (proven in-stream, W-RVT-L2-CHAIN), (b) re-slice and RE-COMPRESS every later member of that partition, (c) rewrite each affected member header (compressed length + 8, and the two unexplained words), (d) change the stored stream's length,
(e) re-seal the page layer (our page code does this for a same-length write) , and (f) leave the other streams alone (no offset references found, above). Even a SAME-length edit changes one member's compressed length, so (b) to (e) apply to it too
for the member it lives in: how RvtIO and our one-value proof handled this on a partition vs a Global stream is the next thing to read, before any numeric or length-changing write of ours.
### FINDING (source read, 2026-12-17, RvtIO @14db78c `src/RvtIO/Writing/PartitionStreamEditor.cs` + `Parsing/PartitionFraming.cs`; read, not run): the CONTAINER layers of a partition write are already built there
RvtIO's internal `PartitionStreamEditor.Apply(raw, tags, idWidth, edits, additions, removals)` replaces whole records (`PartitionRecordEdit(Block, Channel, Owner, Body)`), writes the `[size]...[size]` framing, recomputes the channel 102 / 103
Adler-32 checksums, emits the chain in 128 KB-bounded segments (`flags & 3`), keeps untouched blocks byte-for-byte, writes an EMPTY block signature on an edited block (its bytes are no longer signed by Revit), seals with the page codec and
VERIFIES (page parity, framing, every unedited record byte-equal) before returning. It also has owner REMOVAL and ADDITION internally (for its downgrade writer; removing an owner needs exactly one record in each channel 101 / 102 / 103).
**Public today: only `SaveAs`, `PagedStreamRewrite`, `PartitionRecordRewrite` and the parameter edits built on them.** What this means for the division of work:
1. **We do NOT rebuild the container** (member headers with their length words, re-slicing, re-compression, Adler-32, page seals): that duplicates ~600 lines RvtIO's author validated against real Revit. The ad-hoc member-header measurement above is therefore a
   cross-check of what they implement, not a build item; its two unexplained words are theirs to explain.
2. **What is OURS is the BODY SEMANTICS:** which bytes inside a record body ARE the placement, profile, parameters of an element. That is H2 at body level, and it is the input any move / delete / insert needs, whoever writes the container.
3. **Upstream candidate (e), for the owner's word before anything is posted:** ask IOExtend/RvtIO whether a public "replace this record body" operation (and later owner removal) could be exposed, with the body bytes supplied by the caller and their editor doing
   the framing, checksums, segments, seals and verification. Our contribution would be the body-layout witnesses. This keeps decision 1 (no fork; contribute upstream) and puts the risk where the real-Revit validation is.
Our W-RVT-L2-CHAIN records are their block-0 records (`[size]...[size]`, trailer echo); the mapping channel 101 / 102 / 103 <-> our header / trailer fields is NOT yet checked.
### RESULT W-RVT-H2-BODY + W-RVT-H2-LOCATE (2026-12-17) — what Revit's OWN moves look like in the record body (`scripts/rvt_bridge/w_rvt_h2_body.py`, `w_rvt_h2_locate.py`; counts only; set 1 Revit 2025; public file has no pair >= 1 mm)
Pairs = the same element in two partition streams, same bbox extent, centre shifted >= 1 mm (Revit's own translation). **Findings (measured):**
1. **On every judged pair the chain record differs ONLY in its header bbox (+0x58..+0x88): 19 / 19 (structure) and 3 / 3 (architecture); no other byte of the record changed.** 9 + 22 pairs found, 6 + 3 not judged because the two copies differ in SIZE (those moved with other changes).
   Wrong-shift control: 0 matches. So the header bbox is a CACHE that follows the element; it is not where the move is stored.
2. **Exact coordinate search cannot locate the real placement field:** the changed bbox coordinates occur 3 to 1,000+ times elsewhere in the partition (corner values are shared building coordinates), 0 unique hits on both sides in 22 + 9 pairs. Reported as
   "not discriminative", not as "absent".
3. **Source read (rvt-rs `element_record_plan_profiles.rs`): the reader builds sketched geometry (floor profiles) from the BOUNDING BOXES of separate sketch-line records joined by `owner_reference`, never from endpoints.** What the reader calls geometry is largely bbox-derived;
   Revit's own parametric source (wall location line, instance transform, sketch curves) is NOT located by anything we have measured.
**Consequence (decision-relevant, hypothesis marked):** (a) **editing the header bbox would write a cache, not a move; do not build it.** (b) Revit most likely REGENERATES the cache from its parametric source when it opens a file: unproven, only a Revit open can say.
(c) A geometry write (move / delete / insert) needs that parametric source located first (the next research, unbounded), OR the Revit side: the add-in (Revit API) or an upstream RvtIO operation. **The table's `GEOM_MOVE / GEOM_DELETE / GEOM_INSERT` rows stay `engine_refuses` / `untested`; no new row is justified.**
### RESULT W-RVT-H2-ALLREC (2026-12-17) — is the move stored in some OTHER record of the same stream pair? `scripts/rvt_bridge/w_rvt_h2_allrec.py FILE.rvt [OUTDIR]` (counts only; 8 private set-1 files, public file INCONCLUSIVE as it has no pair >= 1 mm; 0 network syscalls)
Over the files with pairs: **19 stream pairs, 76 moved elements** (centre shifted >= 1 mm, same extent), **1,088 records present in both streams of a pair: 1,045 unchanged or header-bbox-only, 6 body differs, 37 size differs.** A changed record that contains the moved element's id as a u32: **3 in total** (mean 0.00 / 0.00 / 0.00 / 0.41 per moved id against a control id's 0.00-0.55): no more than a control id. **So the move is not stored in a neighbouring record of the chain either.** Left: (a) the bytes OUTSIDE the record chain (RvtIO counts 22,114 keyed-block records "not project elements" and reads each element as a "wide record root block" with named fields: that decoder, not rvt-rs's chain, may be the one that holds Location), (b) Global/* streams and DocumentIncrementTable, which list each increment. **Next probe:** run RvtIO's own named-field walk on both copies of a moved element (its `--inspect` shows only the current copy: add the older stream by cutting the file at the earlier increment), diff the named fields.
### RESULT W-RVT-PLACEMENT-FOUND (2026-12-17) — WHERE THE POSITION LIVES: channel 102 of the element's own record, not the chain record we kept diffing (public file, counts only, 0 network syscalls)
**Why every earlier probe came back empty:** a partition stream holds THREE channels per element (RvtIO `PartitionFraming`: records `[owner][u32 extra if channel != 101][u32 size][body][u32 size]`, channels 101 / 102 / 103). rvt-rs's "chain record" (136-byte header + params, the thing W-RVT-H2-BODY / ALLREC compared) is channel 101. RvtIO's own schema walk covers all three channels exactly (`coverage`: project 101 / 102 / 103 = 28,560 / 28,560 / 28,560 records, 100.00 % exact; family 22,114 each). The element's real data, including its geometry in ABSOLUTE coordinates, is channel 102 (and 103). So "the move is not in the record body" was true of channel 101 only.
**Measured (cross-element correlation, no before/after pair needed; script `scratchpad/tools/corr3*.py`, to be committed as `w_rvt_placement.py`):** for every element of one class and one body size, a body offset p is a coordinate when `f64[p] - bbox_value` is constant across the elements (spread < 1e-6 ft) and `f64[p]` itself varies.
- **Column, 1115-byte layout, n = 92:** plan position (x, y) is stored FOUR times in channel 102: x at body offsets 229 / 500 / 838 / 1043, y at 237 / 508 / 846 / 1051, each equal to the header bbox CENTRE to < 3e-14 ft (z is level-based, no z copy). Larger column layouts (n = 46 and 24 and 16; bodies of 16-19 KB) store the footprint corners and z min / max as absolute coordinates dozens of times.
- **Door, n = 132:** z origin at body offset 494 equals bbox min z exactly; x / y are host-relative (not a plain copy of the bbox).
- **Window, n = 6 (stacked, same x / y):** (x, y, z) at body offsets 498 / 506 / 514 (size-1091 layout): z = level base (min z - 3.248 ft = the sill), so a window's height comes from its sill parameter, its plan position from the host.
**What this changes:** (1) a move is NOT one field; it is every absolute coordinate copy in channel 102 / 103 plus the header-bbox cache in channel 101; (2) the cache (channel 101) really is derived: it equals the channel-102 coordinates; (3) the earlier "do not build a header-bbox move" ruling stands, but the reason to build the move is now concrete: patch the coordinate copies and the cache together. (4) RvtIO's PUBLIC writer API already accepts this: `RvtWriter.Rewrite(source, output, new RvtWriteRequest { PartitionRecordEdits = [new RvtPartitionRecordEdit(PartitionNumber, Channel /*101..103*/, OwnerId, Body /*starts with the 2-byte class tag*/, Block: 0)] })` replaces one framed record body (container, gzip members, Adler-32 and page seals handled by RvtIO and verified): **the "replace record body" operation we thought had to be posted upstream is already in the library; no fork, no upstream request, a small console tool referencing RvtIO.dll is enough.**
**Order from here (spec → RED → build → witness → PR):** (a) `rvtmove` tool (C#, calls `RvtWriter.Rewrite`; refuses an element with more than one copy, as RvtIO does); (b) `w_rvt_move.py`: column XY move by (dx, dy): patch the 8 coordinate copies + header bbox, write, then FORMAT-GATE PASS, rvt-rs reads the new bbox = old + (dx, dy), RvtIO `--inspect` / IFC export places the column at the new position, and every other element is unchanged; RED = patch only the cache, the readers (RvtIO's body-derived export) must then DISAGREE with the cache; (c) generalise by schema: walk each record with the file's own class schema and shift every XYZ-typed point (not directions, not relative offsets); (d) delete and insert follow the same API (remove / add a record trio plus the ElemTable row: hardest, last).
### RESULT W-RVT-MOVE (2026-12-17) — a plan MOVE written without Revit: `scripts/rvt_bridge/w_rvt_move.py` + `scripts/rvt_bridge/rvtmove/` (C# console that calls RvtIO's PUBLIC `RvtWriter.Rewrite`; sandbox, NOT in the Modeller or Viewer yet; public file, counts only)
**What it does:** for a Column whose only records are the one 1115-byte channel-102 FamilyInstance record (92 of 256 columns in the public file), add (dx, dy) to the 4 + 4 absolute (x, y) copies in channel 102 and to the header bbox cache in channel 101, replace BOTH record bodies through RvtIO, then judge. Refuses (never skips) an element with more than one chain record, an own geometry record (channel 103 / larger 102), unequal x / y copy counts, or any network syscall. Build: `RVTIO_BIN=<RvtIO bin> dotnet build -c Release -o ~/.cache/rvt_bridge/rvtmove-bin` in `scripts/rvt_bridge/rvtmove` (needs the OpenMcdf / SharpZipLib / BouncyCastle package refs it already lists).
**Result, two columns, two different vectors (0 network syscalls): `§RVT_MOVE_VERDICT PASS`** — M2 format gate G1-G6 PASS; M3 rvt-rs reads the header bbox = old + (dx, dy) (z and extent unchanged, 1e-6 ft); M4 all 4 + 4 channel-102 coordinate copies equal the new position; M5 1056 / 1056 elements, 0 others with a changed parameter; M6 RvtIO's `--inspect` BBox moved by exactly (dx, dy) (`[160.5, 79.0 …] -> [162.5, 77.5 …]` for (+2.0, -1.5); `[23.0, 79.0 …] -> [19.75, 79.5 …]` for (-3.25, +0.5)). RED (patch ONLY the channel-101 cache): `§RVT_MOVE_RED PASS` = M4 False as required.
**⚠ HONEST LIMIT of the read-back proof (found by the RED run):** RvtIO's reported BBox moved in the CACHE-ONLY RED file too, and its IFC export is byte-identical between the source, the full move and the cache-only file (these columns export no placement). So **both independent readers (rvt-rs, RvtIO) read the channel-101 cache; neither reads the channel-102 body position.** The only check that the BODY moved is our own byte-level re-read (M4). The owner proof rule ("read back onto the canvas") is therefore met for the cache and NOT independently for the body. The body is the more likely truth (the cache equals the body's coordinates to < 3e-14 ft on 92 / 92 columns), but only Revit can say it regenerates the cache from the body: that is exactly the question the one final Revit test answers. M6 stays in the witness as a reader check, M4 as the body check; neither replaces the final test.
**Next:** (1) wire the Modeller's existing `move` change-file op (`modeller/rvt_delta.js`, `GEOM_MOVE`, vector in metres) to this writer through the control table (row `GEOM_MOVE / IfcColumn`: `applies, not Revit-checked`; every other class stays `engine_refuses` / `untested`); (2) widen: classes with own geometry (channel 103), z moves, doors / windows (host-relative); (3) delete / insert (record trio + ElemTable row); (4) the final Revit test of ONE file carrying every supported edit.
### RESULT §RVT-FINAL-TEST (2026-12-17) — everything inferable off-Revit is built; ONE final Revit visit, staged on the owner's USB (`FINAL_REVIT_VISIT\`, README.md inside; public MIT sample, counts only)
**Owner rule (2026-12-17): exhaust inference off-Revit first; Revit is then used only to TUNE offsets; one final visit; no `git push` from the Windows side; also search the Windows PC for other Revit files.** Built and checked here (each with its own witness line, 0 network syscalls):
| op / tool | what it proves | result |
|---|---|---|
| `w_rvt_move.py` | a plan move of a column (1115-byte layout, 92 of 256) = 4 + 4 copies in the FamilyInstance record + 1 + 1 in its 300-byte class-2111 (channel 103) record + header cache | **PASS** x3 columns, RED caught. **Defect found by my own read-back and fixed:** the first version missed the 5th x / y copy in the 300-byte record (old position left behind); `rvt_final_read.py` caught it (`old=1`), the mover now patches every record of the owner |
| `w_rvt_move_learn.py` | **learns the coordinate offsets from the file itself** (same class + same record-size signature = layout group; an offset is an axis coordinate when `value - bbox ref` is the same constant for >= 80 % of the group) and moves 3D | **Wall** (group 16): 19 x / 20 y / 20 z copies learned, move (-0.6, +1.3, 0) PASS (gate, every offset = old + d, cache, others unchanged). **Refuses, with the reason:** columns that carry their own geometry (groups 7 and 9): only z learned, x / y not absolute copies; doors: records span two partitions (RvtIO also refuses "more than one project record"). A hosted element (door in a wall) is NOT carried by moving its host: the writer moves ONE element |
| `rvt_final_build.py` | ONE file with every supported edit: 6 window Marks (one `edit-parameters` batch) + columns A, B, C moved (body + cache) + **control D** (body moved, header cache left OLD) + **control E** (cache moved, body left OLD) | gate PASS; read-back `A,B,C ACCEPTED (old=0 new=5)`, D body NEW / cache OLD, E body OLD / cache NEW, Marks 6 / 6 |
| `rvt_variants_build.py` | the same edit families as separate files so a refusal in Revit is attributable (02 moves, 03 controls, 04 window Marks, 05 column Marks, 06 wall move) | all gate PASS |
| `w_rvt_delete.py` | EXPERIMENTAL delete = drop the element's row from `Global/ElemTable` (`[u16 1411][u32 count][count x 40-byte rows, u64 id at row offset 20][24-byte tail]`) through RvtIO's public `RvtPagedStreamEdit` | identity rewrite round-trips (inflated payload equal), probe: gate PASS, rvt-rs 1056 -> 1055, id gone, others unchanged. **Whether Revit accepts it (and whether the increment table / `Global/Latest` counts must change too) is only answerable by the visit: file `07_delete_probe_EXPERIMENTAL`** |
| parameter sweep (same folder) | which other classes RvtIO writes | window Mark 6 / 6 and **column Mark (2 of 2)** accepted; Comments on columns "not verified for this family"; wall / door / room: "more than one project record" (several copies in the increment history); floor / pad: "cannot be written on this class" |
| **insert** | adding a new element | NOT built: the public writer replaces existing records only; no add / remove record operation |
| insert, second look (owner "why not now?") | could an INSERT reuse a leftover record? Idea: add an `ElemTable` row (a paged-stream edit works) for an id that already has records, and replace its record bodies with a clone | **No usable slot.** Public file: 22,485 ids have a channel-101 chain record, 154 of them have NO `ElemTable` row, and those 154 are small (193-241-byte) link / symbol records with no channel 102 / 103 record, so there is nothing to replace with a cloned body. A real insert needs an operation that ADDS a record (RvtIO has none: upstream request or the Revit-side add-in). Recorded, not built |
**What the visit decides** (decision table, read by `rvt_final_read.py` on Revit's re-save, layout independent: it counts doubles equal to the old / new position in every framed record of the owner; verified on Revit's 2026 re-save of the earlier file: the same 4 + 1 copy structure is kept, so the reader works on 2026 layouts): A-C ACCEPTED + D cache NEW + E cache OLD = Revit loads the BODY position and rebuilds the cache from it; A-C ACCEPTED + D cache OLD + E cache NEW = Revit keeps what we wrote, the cache is independent; A-C REVERTED = Revit ignores the body position (diff the two re-saves to tune the learned offsets). R2 (Revit's re-save of the UNTOUCHED file) is the baseline of what Revit changes by itself.
**Forensic leads recorded this session:** (1) RvtIO reads the change log only for ROUTING and IDENTITY (`Global/DocumentIncrementTable` = one row per save: partition, greatest episode, element counts; `Global/History` = episode GUIDs; per-element `m_lastModificationDate` in `Global/ElemTable`); it does not read what a save changed. (2) A Revit-made save (the architecture model's own `.0001` backup next to the model): 11 of 82 streams differ = one NEW partition appended, one partition shrunk, `ElemTable` 12 bytes (ten rows' last-modified episode +1), increment table / History / Latest updated; the 10 elements touched are byte-identical records MOVED to the new partition. (3) Our in-place edits touch ONE stream (`Partitions/N`) and leave `ElemTable` / increment table / History stale: Revit 2026 nevertheless opened the edited file (earlier verdict), so an in-place rewrite is tolerated. (4) Revit's journal records `Open`, `Save As`, `Quit` as replayable `Jrn.Command` / `Jrn.Data` lines: the visit's journal template is built from it (untested as a replay).
**Visit scope after the owner's last two rulings (2026-12-17):** (1) *"all ops necessary to prove we can do all ops and not break the RVT"*: the README now carries a table of the Modeller's 42 edit kinds with what the visit vouches for (set_param, move xy / z, delete probe, no-edit RvtIO rewrite `08`, wall xyz move `09`) and, for every other kind, the refusal reason (no add-record operation in RvtIO's public writer: insert and the shape-creating kinds; level set refused by RvtIO; rotate / mirror / scale / array / fillet / chamfer / cut / join / retype: fields not located). (2) *"leave it to the minimal for Revit: its opening log to say nothing is wrong. Is that a complete signal?"* **No.** A clean open only says Revit accepted the file; Revit can repair, regenerate or ignore an edit silently. The minimal complete signal = clean open log + Revit's own RE-SAVE read back by `rvt_final_read.py` (edits kept?) + the Audit pass, for the MAIN file and the untouched original (R1, R2, R1a, R2a mandatory); the variants are open-only and only needed to localise a refusal.
**"Fail here, not there" — the Modeller-style read of every written file (`w_rvt_modeller_read.py`, owner 2026-12-17):** RvtIO's compact-JSON export is the property set the Modeller imports. Each variant is exported (54,767 objects) and diffed object by object against the untouched sample; the diff must equal the EXPECTED set exactly. Result: MAIN = the 6 window Marks (93 / 1 / 2 / 3 / 4 / 5 → FIN-1 … FIN-6) + control D loses its computed Volume (RvtIO notices the body / cache disagreement); `02` moves A-C: 0 diffs (consistent moves leave every property intact); `03` controls: only D's Volume; `04` 6 Marks; `05` 2 column Marks; `06` / `09` wall moves: 0 diffs; `08` RvtIO no-edit rewrite: 0 diffs; baseline against itself 0 diffs; the deliberate wrong expectation FAILS as required. **Finding that the check surfaced:** `07` (delete probe) removes 3 objects, not 1 (the element + 2 dependent objects without an external id), so a delete drags derived objects out of the export. Positions are not in this property export: the wall move is read back by RvtIO's `--inspect` BBox (`06` delta (-0.6, +1.3, 0), `09` delta (-0.4, +0.9, +0.5): both exact). (The first Playwright route, opening the file through the Viewer's `?rvt=1` door headless, sat idle for 15 min and was abandoned: not a result.)
**More ops built (experimental, all gate PASS):** `w_rvt_retype.py` — GEOM_RETYPE: a door's type id sits in the body of BOTH partition copies; patched, **rvt-rs and RvtIO both read the new type, RED (no patch) reads the old one**: the first op with a real body-level read-back (file `10`). `w_rvt_flip.py` — GEOM_ROTATE, 180° only: across the 92 columns the only bytes separating the two orientations (81 / 11) are the sign bits at body offsets 607 / 615 / 623; flipping them reproduces a template column of the opposite orientation byte for byte (file `11`). A 90° turn is not inferable (only two orientations occur in the file).
**ARCHITECTURE NOTE (owner 2026-12-17: "should we be able to save in multiple formats? a connection method like JDBC? will we reuse all of Modeller and Viewer, no rewrite for RVT?")** — YES to all three, and it is already the design:
* The Modeller and Viewer work on the SQLite building DB (WHAT / HOW / WHERE), never on a `.rvt`. RVT is a DRIVER at the edge, like IFC: **read** (`.rvt` → DB through RvtIO, the Viewer's `?rvt=1` Open door) and **write** (DB changes → a copy of the `.rvt`). No Modeller or Viewer tool is rewritten for RVT; every edit tool (move, delete, set_param, retype, rotate …) stays as it is.
* The JDBC-like contract, three functions per format: `open(source) → DB rows`, `diff(DB, source-as-read) → change set` (`modeller/rvt_delta.js` is that for RVT: ops with the element's ElementId + GlobalId and its source file sha256), `apply(source copy, change set) → new file + report`. The format's CAPABILITY TABLE plays the role of JDBC's `DatabaseMetaData.supports…`: `modeller/rvt_write_capability.json` says per edit kind and class what this driver can land, with a refusal reason for the rest. An op a driver cannot land is NOT lost: it stays in the SQLite DB (and the change file's `not_applied_here` list) and can go to another format.
* Save as SQLite → reopen → save back as RVT works under two conditions: (1) **the carrier**: an RVT save-back is a PATCH onto the original `.rvt` (a standalone local copy); we do not author an `.rvt` from a DB alone (authoring stays in Revit; we assemble and hand off, project strategy), so the DB must keep each element's provenance (source sha256 + ElementId + GlobalId; `rvt_delta.js` already writes them) and the change set is always computed against the ORIGINAL read state, so save → reopen → save yields the same change set; (2) **units**: the Modeller DB is in metres with a georef offset, the writer takes feet (`dx_ft = dx_m / 0.3048`): the conversion belongs in the wiring step, not in the writer. IFC-origin DBs have no RVT carrier: they save to IFC / SQLite only.
* The sandbox tools (`w_rvt_move*.py`, `w_rvt_retype.py`, `w_rvt_flip.py`, `w_rvt_delete.py`, `rvtmove`) deliberately do NOT touch the SQLite DB: they are the `apply` step, proven on files first (separation of concerns). Wiring = the control-table rows + a small `apply` adapter behind the existing Save back to Revit; nothing in the DB schema changes.
**Open (left for the visit / later):** wiring `GEOM_MOVE` into the Modeller change file path (`modeller/rvt_delta.js` already emits `kind: 'move'` with `vector_m`; control-table row to add after the verdict); rotation; own-geometry columns and doors (host-relative); delete / insert.
### 6. Order (each: spec → RED → build → witness → PR)
1. ✅ **DONE 2026-12-16 (witness, see RESULT above)** **W-RVT-CAPABILITY + the table + seed rows** (bim-ootb): RED = a registry kind with no row → INCONCLUSIVE; a `two_reader_proven` row citing no GREEN log → WRONG.
2. ✅ **DONE 2026-12-16 (witness, bim-ootb #4063)** `rvt_delta.js` and the menu read the table instead of the hard-coded `rvtio_unsupported` / text-only rule (deletion budget: the special cases go).
3. ✅ **DONE 2026-12-16 (witness, bim-ootb #4064)** the feedback intake (written as `scripts/rvt_feedback_apply.js` + `applyFeedback` in `modeller/rvt_capability.js`, JS not Python: the table's other readers are JS).
4. **Increment-history study H1 / H2** (counts only; files saved by the team's licensed Revit, decision 6b): H1 = per file, how many elements hold more than one record copy;
   H2 = for those, which FIELD CLASSES differ between copies (placement / parameter / relationship / cached geometry). Question it answers: what Revit itself changes on an
   edit, learned from its own saves, before we write a move. Output: field-class counts, never values or names.
5. L2 per-class record round-trip (decode → encode → byte-equal on every record of the corpus): **moved up (owner 2026-12-16: *"if rvtio is giving us insight into rvt makeup, parsing it out, why can't we reverse track back in, now that we can compute its trailing checksum back?"*)**. The checksum is solved (page seals + record checksums: our page code wrote a same-length value two readers accept); what is not solved is the exact inverse of each class's field encoding and everything that points at the changed bytes (lengths, offsets, increment tables, re-cut compressed pages). L2 IS that inverse, proven per class on the corpus BEFORE any new write class, and its reach (which classes round-trip, which do not) becomes rows in the table. Then the L4 IFC-delta witness.
6. Only then: a class beyond RvtIO's scope (numbers, then move), each ending as a table row, each with `revit=not_opened` until a feedback record says otherwise.

## §RVT-FORMAT-GATE — SPEC 2026-12-17 (owner: "can there be a final format checking?"): ONE command that judges any .rvt we write, without Revit. Written before code.
**ISSUE IT EXPOSES:** after the first Revit verdict (one parameter edit accepted) the next question is "must Revit be opened for every further edit?". Most of what Revit could reject is FORMAT (seals, checksums, record framing, header, rewrite parity); that part can be judged by us. What it cannot judge is whether Revit accepts the MEANING of a record body (geometry). The gate says which of the two a PASS covers, and never claims the second.
**`scripts/rvt_bridge/w_rvt_format_gate.py FILE.rvt [--source SRC.rvt --planned ID[,ID…]] [OUTDIR]`; every layer runs, every layer prints its own `§RVT_GATE_<layer>` line, then ONE `§RVT_GATE_VERDICT`:**
| layer | judged by | PASS means |
|---|---|---|
| G1 pages | `w_rvt_pages_verify.py` | every checksum-paged stream valid, flipped-bit RED caught |
| G2 header | `w_rvt_l2_header.py` | every record header invertible (L2a-c), RED caught |
| G3 chain | `w_rvt_l2_chain.py` | record size word / trailer echo / resize arithmetic hold |
| G4 engine | RvtIO `save-as --check` through `rvtio_nonet.sh` | engine accepts the file, 0 network syscalls |
| G5 parity | RvtIO `save-as` with NO edit, SAME FOLDER as the source (cross-folder is refused, §RVT-LANE correction 2026-12-17) | every OLE stream byte-identical to the input |
| G6 readers | rvt-rs `rvt-elements` (+ RvtIO diff when `--source`) | element id set and per-element decode equal the source except the `--planned` ids; with no `--source`: the file reads, count > 0 |
**Verdict words:** `PASS` only when G1-G6 all judged and passed; `FAIL` if any layer judged and failed; `INCONCLUSIVE` if a layer could not run or judged nothing (zero records, tool missing, no network proof) — never PASS. **COVERS: format. DOES NOT COVER: Revit's acceptance of a record body (only Revit says that; the per-class `revit_opened` rows in `rvt_write_capability.json` are that evidence).** The verdict line prints `revit_calibration=<n classes opened>` so a reader sees how far Revit has ever vouched for what the gate passes.
**RED (the gate must be able to fail):** a copy with ONE byte flipped inside a paged stream must give `FAIL` at G1 and a non-PASS verdict; a copy with a record-header byte flipped must fail G2 or G3. A gate whose RED passes is broken.
**Witness runs recorded in this section: files = public original, our edited file, Revit's 2026 re-save; plus RED.**
**RESULT 2026-12-17 (`w_rvt_format_gate.py`, 0 network syscalls):** public original, our edited file and Revit's 2026 re-save each `§RVT_GATE_VERDICT PASS` (G1-G6 all PASS; G5 = 20 / 20, 20 / 20 and 13 / 13 streams identical). **RED:** one byte flipped inside the largest paged stream of a copy of the re-save → G1 FAIL, G4 FAIL, G5 FAIL, verdict not PASS (`§RVT_GATE_RED … G1_must_be_FAIL=True`). Finding while building it: G1 must run under plain `python3` (numpy), the others under `-I`; a verdict of `null` (tool did not run) is reported INCONCLUSIVE, never PASS, which is how the first run correctly refused to pass.
**OWNER PROOF RULE (2026-12-17, verbatim intent):** "no more Revit until all the off-Revit work is done, then ONE final test; the ability to read an edit back through RvtIO onto the canvas is good enough proof it works off Revit." So the proof ladder for every write is: gate PASS + RvtIO and rvt-rs read the edit back + the Modeller canvas shows it; every row stays `revit_unverified` (never `revit_opened`) until the single final Revit open, which is recorded as ONE feedback record per kind of edit.
**Risk the rule accepts, stated once:** the readers build geometry from the header bbox cache (§RVT-PARITY H2 finding 3). A move written ONLY into the cache would read back as moved on the canvas while Revit, which regenerates the cache from its own parametric source, could drop it on open. The final test is the arbiter; a refusal there goes into the control table as data (decision 9).


## §RVTIO-NONET — the no-network wrapper (item 7b) · SPEC 2026-12-16
Issue it closes: RvtIO is a third-party .NET program that reads (and will write) the team's private .rvt files; a run that opens
any socket is a possible leak, and today nothing would notice one. Every RvtIO run in this lane goes through ONE script:
`scripts/rvt_bridge/rvtio_nonet.sh <rvtio args...>`.
1. **Pin gate:** refuses (exit 90, `§RVTIO_PIN ... verdict=REFUSED`) unless the RvtIO source checkout HEAD is the pinned commit
   (`RVTIO_PIN`, today `14db78c`) and the binary is newer than that checkout (built from it). Moving the pin = the UPDATE RULE first.
2. **Environment:** `DOTNET_EnableDiagnostics=0` (removes the diagnostics IPC socket), `DOTNET_CLI_TELEMETRY_OPTOUT=1`,
   `DOTNET_ROOT=~/.dotnet`.
3. **Trace:** runs under `strace -f -e trace=socket,socketpair,connect,bind,sendto,execve`; the trace goes to a log next to the run.
4. **Verdict line** `§RVTIO_NONET exit=<rvtio exit> execve=<n> socket=<n> inet=<n> inet6=<n> unix=<n> netlink=<n> connect=<n> verdict=…`:
   PASS only when socket = socketpair = connect = 0 AND execve ≥ 1 (the trace saw the program start); **INCONCLUSIVE** when execve = 0
   (strace traced nothing: a vacuous 0) or strace is missing; **FAIL** on any socket. The script exits non-zero on FAIL / INCONCLUSIVE /
   REFUSED even when RvtIO itself succeeded, so a caller cannot mistake a leaking run for a good one. RvtIO's own exit code is reported.
5. **Witness W-RVTIO-NONET** (proves the wrapper can say WRONG, not only PASS): on a PUBLIC file (magnetar-io MIT), run `info` twice:
   (a) with `RVTIO_NONET_KEEP_DIAG=1` (diagnostics left ON) → expect FAIL with unix ≥ 1 (the baseline's AF_UNIX socket);
   (b) default → expect PASS with socket = 0; (c) a fake pin → expect REFUSED. All three must hold; any other outcome is RED.
Windows (migration): no strace there; the same verdict contract is kept by a firewall block + connection check (§MIGRATION).

**§RVTIO-NONET RESULT 2026-12-16 — W-RVTIO-NONET GREEN 4 / 4** (public file 2024_Core_Interior.rvt, magnetar-io MIT; log
`~/.cache/rvt_bridge/runs/nonet/w_rvtio_nonet.log`): diagnostics ON → `socket=1 unix=1 verdict=FAIL` (reproduces the baseline's one AF_UNIX
socket, so the wrapper can say WRONG); diagnostics OFF (the default) → `socket=0 connect=0 execve=1 verdict=PASS`, both for `info` and a full
read to JSON; a wrong pin → `§RVTIO_PIN … verdict=REFUSED`, RvtIO not started. From now on no RvtIO run in this lane counts unless its
`§RVTIO_NONET` line says PASS.

## §MIGRATION TO THE WINDOWS (.NET) PARTITION (owner 2026-12-16)
> *"At a planned time after clearing next session, we be switching Claude Code work to our .Net partition, where this lane's prompts/# shall
> be pulled to resume there. Thus all context must be recorded to allow smooth resume there without need to reboot back. It does have rvt
> there, so the handling mechanism work files here should be pushed for its pull. Advise what else before we reboot so not to forget any
> luggage. Or advise to update a USB that we can refer over."*

**Why a USB is needed:** the Windows partition is BitLocker-encrypted (Linux does not mount it) and Windows does not read this ext4 disk, so
nothing crosses except git and a carried folder. **Two halves:**
1. **Git (public):** this file and every section it maps to, all `scripts/rvt_bridge/` witnesses, the film builders, the docs. Pushed.
2. **The luggage (PRIVATE, USB or the owner's own Drive, never git):** staged by the Linux session at `~/rvt_luggage/` with its own
   README (setup order + what each item is): Claude's global CLAUDE.md, the memory folder and hooks (they live outside the repos); the no-LFS
   git guard and settings; a manifest (path, size, SHA-256) of the 16 .rvt files, the two set-1 building DBs and the Revit IFC export
   folders, so the Windows session finds the SAME files on its own disk by hash; 103 small run logs (the baselines); the trailer and Part VII
   films. Not carried: the 3 GB of dumps / IFCs (regenerate) and the 14 GB 4D caches (rebuild).

**Setup on Windows, in this order:**
1. The no-LFS settings FIRST (luggage `git/`), then clone bim-compiler (master) and bim-ootb (main), then install the guard hooks.
2. Claude Code: global CLAUDE.md + the memory folder into the new project's memory path + hooks (luggage README step 2). Then `resume rvt`.
3. Toolchains: Git + `gh auth login`; Python 3 with ifcopenshell, olefile, numpy, pillow; Node + `npm ci` (web-ifc, sql.js, puppeteer);
   Rust (rvt-rs); the .NET 10 SDK (RvtIO's `global.json` pins 10.0.100; it builds `-f net8.0` too); ffmpeg and mkdocs for films / docs.
   WSL2 is the easy way to run the bash scripts (`run_pair.sh`, the film `build.sh`, the hooks).
4. Rebuild the readers at the SAME pins: rvt-rs v0.29.0 @ `4980cbe` (github.com/DrunkOnJava/rvt-rs, `cargo build --locked --release`);
   RvtIO @ `14db78c` (github.com/IOExtend/RvtIO, formerly mahach666/RvtIO; `dotnet build src/RvtIO.Cli/RvtIO.Cli.csproj -c Release -f net8.0`).
   Same commits = the supply-chain reads already done still hold.
5. **Re-baseline before any new work (this is also the lane's first REAL Windows test, item 2):** W-RVT-PAGES-VERIFY on set 1 (423 paged
   streams valid across its 8 files), the page codec (9,662 / 9,662 non-last pages), RvtIO `save-as --check` on the A0 v2 copy (regenerate it
   with `scripts/rvt_bridge/a0/` first), and the 4D / 5D census on two files: every number must equal the luggage logs; a difference is a
   Windows finding, logged here, never silently re-baselined.

**⚑ UPSTREAM CONTRIBUTIONS, once on the .NET partition (owner 2026-12-16, verbatim: *"Make a note when we ready to contribute any
improvement to the repo once we switched to .Net"*).** On Windows we build and test RvtIO natively (its home platform) and, where Revit is on that
partition, can check an edited file in real Revit, which RvtIO's own write claims rest on. From then on, improvements we find go UPSTREAM as pull
requests to RvtIO (MIT; and to rvt-rs, Apache-2.0, for reader points), never as a fork (decision 1 stands: we pin, pull, and contribute).
Rules: one problem per PR, each with a public fixture or a synthetic test (never a team .rvt, a name, a path or a value; counts only, as in the
upstream report item 3); the boundary lines of decision 6 hold (observe only licensed / owned files; no Autodesk binary disassembled); credit
both ways. **Ready when:** the re-baseline (step 5 above) is green on Windows and RvtIO builds there from the pin with its own test suite passing.
**Candidates, all measured on Linux 2026-12-16 (MODELLER_MASTER §RVT-READER-COMPARE, §RVT-WRITE-NUMERIC):**
(a) the writer refuses any element whose record occurs more than once in the file (`ParameterWriter.cs:233`, files saved in increments;
fair sweep: 10 of 14 tries in the architecture file; issue DRAFTED as a follow-up to their #32): first ask upstream whether "current copy" resolution (the reader already has it,
`--resolve-current-copies` is its default) can be reused by the writer; (b) wall Unconnected Height / Top Offset refused on real walls
("no verified layout" / "dependencies not verified"); ~~(c) `missing-metadata`~~ (our setup: output in another folder; not an upstream point);
(d) IFC export: an IFC4 option, the type name as Revit writes it ("Family:Type"), a storey for furniture (0 / 132), the 26 plumbing terminals
not read. Each goes upstream as an issue first, a PR only where the maintainer agrees on the approach.

**Windows differences to handle, not to guess:** there is no `strace`: the no-network wrapper (7b) becomes a Windows Firewall outbound-block
rule for the reader binaries plus a connection check (`Get-NetTCPConnection` before / after), or the run moves into WSL; cache root
`%USERPROFILE%\.cache\rvt_bridge\`; private paths stay arguments only. If Revit is installed on that partition, the add-in becomes testable,
but it stays PARKED until the owner says otherwise.

**Before the reboot (the next Linux session's closeout checklist):** (1) every lane branch pushed (`git rev-list --count origin/<b>..<b>` = 0;
2026-12-16: all lane PRs merged except this file's last PR); (2) the SHARED checkouts hold uncommitted files from OTHER sessions (68 in
bim-compiler, 10 in bim-ootb at staging; listed in the luggage's `private/UNCOMMITTED_*.txt`): their owners commit and push them, or they
stay on the Linux disk; (3) re-stage the luggage if any log changed after 2026-12-16 (same command as the staging, recorded in the luggage
README), then copy `~/rvt_luggage/` to the USB and check its README opens; (4) note on the USB which Linux session staged it.

## §RVT-AFFIRM — the one-time licensed-user affirmation box (merged here 2026-12-18 from `prompts/RVT_AFFIRMATION_BOX.md`; BUILT, bim-ootb #4067)
STATUS 2026-12-18: **wording B CHOSEN by the owner ("go with your advice"); BUILT in bim-ootb PR #4067 (branch feat/rvt-affirm), W-RVT-AFFIRM 13/0, breaks skip / nostore / runanyway each exit 1; the user guide paragraph is NOT written yet; i18n beyond English NOT done.**
SCOPE: a modal shown once per browser storage (it returns whenever the cache / site data is cleared) before BIM-OOTB reads or writes a Revit (.rvt) file. Spec only; to be merged into `prompts/RVT_LANE.md` as owner decision 10. Read the log after every run; a verdict that judged nothing is INCONCLUSIVE.
Owner request (2026-12-18, verbatim intent): one-time agreement box, whenever cache is cleared, stating the licensed-user affirmation, that a Revit file is for interoperability by licensed users only, no affiliation, not complicit in any contravention of US law governing commercial software, and the clean-room statement.

### 1. Where it triggers (one shared module, lazy-loaded, no eager weight)
- Viewer: the `?rvt=1` Open door (the .rvt route labelled "Revit file (trial)").
- Modeller: `window.__openRvt` (open) and Export > "Save back to Revit..." (save), and the local-instrument hand-back.
- Any future .rvt route calls the same function `RvtAffirm.ensure(context)` and proceeds only on `{ok:true}`.
- Not triggered for IFC or any other format.

### 2. Behaviour
1. `ensure()` reads `localStorage['bimootb_rvt_affirm_v1']`. Present and equal to the current text hash: return ok (no box).
2. Absent or text changed: show the modal (focus trapped, Esc = decline, keyboard operable, text selectable). Buttons: **I affirm** / **Cancel**.
3. I affirm: store `{v:1, textHash, at:<ISO time>}`; log `§RVT_AFFIRM state=affirmed`; continue the open or save.
4. Cancel: store nothing; log `§RVT_AFFIRM state=declined`; the open / save does NOT run; no file bytes are read.
5. Clearing site data / cache removes the key, so the box returns (this is the owner's "whenever cache is cleared"). It is a notice and a record in the user's own browser; nothing is sent anywhere.
6. The text is versioned: a changed text re-asks.

### 3. THE TEXT: owner's wording (A) and the record-accurate wording (B). DECIDED: B ships (owner 2026-12-18)
**A (owner, verbatim):** "Do you affirm that you are a licensed Revit user and your use of BIM-OOTB is not in contravention of its license agreement? a Revit file is only for interoperatability purpose by licensed Revit users. BIM-OOTB is not affiliated with any other project or software but do not wish to be complicit in any contravention of US Law governing commercial software. We did not reverse-engineer Autodesk but only clean room implement the file format rvt."
**Differences between A and the lane's own recorded decision 6 (RVT_LANE.md), the reason B exists:**
1. "its license agreement": whose? Say **Autodesk's license agreement for Revit**.
2. "not affiliated with any other project or software": the lane credits and uses RvtIO and rvt-rs (third-party clean-room readers), so "any other project" is not literally true. Say **not affiliated with Autodesk**, and credit the readers elsewhere (the guide).
3. "We did not reverse-engineer Autodesk but only clean room implement the file format": decision 6 records that our OWN work includes byte-level observation of files saved by a licensed Revit (the learned placement layouts, A0 comparisons) and calls this "reverse engineering, proceed under interoperability, the licensed user's prerogative". A user-facing sentence that says "we did not reverse-engineer" would contradict the owner's own record. What IS true and checkable are the three boundary lines: no Autodesk program is disassembled, no Autodesk SDK is used by the readers or the writer, and observation runs only on files of licensed users.
**B (proposed, consistent with decision 6):**
> **Revit file support: please confirm.**
> Do you affirm that you are a licensed Revit user, and that opening or saving a Revit file here is consistent with your Autodesk license agreement?
> Revit files are supported for interoperability by licensed Revit users only. BIM-OOTB is not affiliated with, endorsed by or sponsored by Autodesk, and contains no Autodesk code or SDK. No Autodesk program was disassembled: Revit file support is built from third-party clean-room readers and from observing files saved by licensed Revit users.
> We do not wish to be complicit in any contravention of US law governing commercial software.
> [ I affirm ]  [ Cancel ]
Secondary legal notes in the lane (w6) are NOT legal advice; the final wording is the owner's call, ideally with counsel.

### 4. Witness (spec first; W-RVT-AFFIRM; named issue: does the box really gate every .rvt route, exactly once per storage, and fail closed?)
| # | Check | Break that must FAIL |
|---|---|---|
| A1 | fresh storage: Viewer `?rvt=1` open -> modal shown, **no .rvt byte read until I affirm** (assert the reader was not called) | skip the gate |
| A2 | affirm -> key stored, open proceeds; a second open in the same storage shows NO modal | store nothing |
| A3 | Cancel -> nothing stored, open does not run, `§RVT_AFFIRM state=declined` | run the open anyway |
| A4 | clear storage -> the modal returns | persist elsewhere (IndexedDB) |
| A5 | Modeller open, and Save back, are gated by the same key (one affirmation covers both pages on the same origin) | ungated save |
| A6 | IFC open shows no modal | gate all formats |
| A7 | text hash change re-asks | ignore the hash |
| A8 | a11y: focus lands in the modal, Tab stays inside, Esc declines | n/a |
Data-level assertions only (DOM state, storage, call counts), software GL, no screenshots. Cost lines per the PERF BUDGET: the module is lazy, not on the boot path (boot-weight ratchet must hold); add it to the service-worker precache audit.

### 5. Build notes
Work in a `/tmp/wt-*` worktree off fresh `origin/main` (the shared checkout is edit-blocked); new shared module `common/rvt_affirm.js` + one i18n key block (English first, other languages follow the text decision); spec § first, witness second, then code; bump `sw.js` per the usual rules. Add the user-guide paragraph (the Modeller guide already has a legal-basis section: keep the two consistent). Not built until the owner picks A or B (section 3).

## §RVT-EXPORT-STUDY — can the Civil Works model be written out as a .rvt? CONCEPT ONLY (merged here 2026-12-18 from `prompts/RVT_EXPORT_STUDY_CIVILWORKS.md`)
SCOPE: THEORY / CONCEPT PROVING ONLY (owner 2026-12-18: "just in theory for concept proving, not for production use. Not part of the scope nor film"): not part of the prospect work, the film, or any deliverable. A study plan only, to be merged into `prompts/RVT_LANE.md` (on master; not in this working branch) as its own section. Nothing is built or run.
The owner (2026-12-18): "on the rvt write out it is to prove if it works. It is a novelty to study." Read the log after every run; a verdict that judged nothing is INCONCLUSIVE, never PASS.
Names: say "Civil Works" only (no project or agency names, per the owner's rule of 2026-12-18).

### 1. What is known (from the lane's own records, 2026-12-18)
- Lane rule (RVT_LANE.md, "Reading"): Revit CREATES; this lane MAINTAINS and INTEROPERATES: no element creation (insert, wall, slab, loft ...).
- Control table `modeller/rvt_write_capability.json`: insert / move / delete = `engine_refuses` for RvtIO (write scope is parameters only); the other geometry kinds are `untested`; only window Mark (`revit_opened`) and a few Comments rows are proven.
- So "Civil Works → .rvt" is NOT a gap in one witness: no route creates elements. The study asks which route could, and what proves it.

### 2. The ladder (each rung = one measurable claim, in this order; stop at the first that fails)
| Rung | Claim | Route | Proof (a data row, not eyes) |
|---|---|---|---|
| R0 | a person with Revit imports the source IFC and saves a .rvt | Revit's own IFC import, on a Revit machine | our reader (rvt-rs) and RvtIO read the saved file: element count and classes == the acceptance targets (section 3); an independent count by IFC class |
| R1 | the same on the SMALL slice first (section 3 slice S1) | as R0 | same, plus the file opens in a second Revit release if available |
| R2 | ~~a commercial toolkit writes a .rvt~~ DROPPED 2026-12-18 | ODA's BimRv SDK is a closed, licensed commercial toolkit; the lane works with open, clean-room readers and writers (rvt-rs, RvtIO), so it is not needed for a concept study | none; revisit only if the owner asks |
| R3 | our own writer creates elements | see section 7 (the curiosity PoC, owner 2026-12-18); the lane's boundary lines apply (read via third-party clean-room readers, observe owned files only, never disassemble Autodesk code) | section 7 |

### 3. Acceptance targets (from `CivilWorks.db`, read 2026-12-18; fill the "got" column from the .rvt)
Whole model 19,892 elements. Slice S1 (typed classes that have native Revit categories): IfcBeam 1,851; IfcSlab 587; IfcRailing 2; IfcPipeSegment 1,355; IfcPipeFitting 707 = **4,502**. The 15,390 `IfcBuildingElementProxy` elements (piles, road pieces, lamps ...) can only arrive as generic models: judge them by COUNT, not by category. Compare per class, and say which are lost, merged or renamed. Geometry check: total volume of closed shells per class vs the volume read back (tolerance stated before the run).
| Class | expected | got (reader) |
|---|---|---|
| IfcBeam | 1,851 | |
| IfcSlab | 587 | |
| IfcRailing | 2 | |
| IfcPipeSegment | 1,355 | |
| IfcPipeFitting | 707 | |
| IfcBuildingElementProxy (all disciplines) | 15,390 | |

### 4. Owner decisions needed (⛔)
- ~~Q1~~ **ANSWERED:** concept only, not scope, not film: no Revit visit is spent on it.
- ~~Q2~~ **ANSWERED:** ODA not needed (closed source).
- ~~Q3~~ **ANSWERED:** "works" as the industry understands it, section 6.

### 5. Not claimed
No export has been run. IFC proxies from Civil 3D (IFC2X3) are expected to import as generic models; that is an expectation, not a measurement.

### 6. "Works", as the industry understands it (owner 2026-12-18; model-exchange acceptance in the buildingSMART sense, to be tightened with the owner's sources if wanted)
A conversion works when ALL of these hold, each read by a reader, not by eye:
1. the receiving tool opens the file clean: no corrupt / repair / audit message (the lane already logs the Revit journal for this);
2. element counts per class or category match the source (section 3), with losses, merges and renames named;
3. geometry is faithful within a tolerance stated BEFORE the run (volume per class, and position of a sample);
4. properties survive: names, types, levels and the property sets that carry meaning (for example the piles' length and diameter);
5. identity survives: the global ids (IFC GlobalId) round-trip, so a later change can be matched back.
Anything short of 1 to 5 is reported as partial, with the failing item named. Because this is a concept study, a partial result is a valid finding.

### 7. THE CURIOSITY PoC: a pure IFC to .rvt, no Revit, no Autodesk code (owner 2026-12-18: *"We got RvtIO and done rvt work to infer. Saying there has never been a pure IFC to rvt begs a poc out of curiosity."*)
Still concept-only: not the prospect, not the film, not production. A falsified rung is a result.
**Prior art (web search 2026-12-18, one pass, not exhaustive):** no library found that writes a native .rvt from IFC without Revit; RvtIO ([IOExtend/RvtIO](https://github.com/IOExtend/RvtIO)) reads .rvt/.rfa and exports IFC/JSON, its maintainers state no general .rvt writer; rvt-rs ([DrunkOnJava/rvt-rs](https://github.com/DrunkOnJava/rvt-rs), Apache-2.0, clean-room) has a stream-level writer that is byte-preserving on 13 of 13 streams while its field-level semantic writer is pending; Autodesk's own routes need Revit (desktop, LT, or cloud automation). So "never a pure IFC to .rvt" is consistent with what I found; I cannot prove "never".
**Ladder (stop at the first rung that fails; each rung is proved by TWO independent readers, rvt-rs and RvtIO, per the lane's standing rule, no Revit):**
| Rung | Claim | Proof |
|---|---|---|
| P0 | container round trip: the public MIT sample .rvt, re-emitted stream by stream, reads identically | both readers: same element count and class list; sha of unchanged streams equal |
| P1 | clone-insert: one existing element record copied as a NEW element id (instance table, partition entries, counts updated) | both readers: count +1, the new id found, class and parameters equal the source's |
| P2 | placement from IFC: an IFC with N instances of one class (columns) becomes N cloned records at the IFC positions; shapes stay the template family's | both readers: N new elements, positions within the stated tolerance (the lane's tuple-move rule: positions are channel-102/103 record bodies); GlobalIds mapped back |
| P3 | arbitrary shape from IFC mesh (a direct-shape style solid) | only if the solid encoding is found by observing owned files; may be impossible; say so |
| P4 | Revit opens it clean | needs a Revit session: NOT in scope (owner); parked |
**Where it can run:** RvtIO is .NET and rvt-rs is Rust/Python; this Linux machine has neither `dotnet` nor `cargo` (checked 2026-12-18), and the lane's tools and files are staged at `~/rvt_luggage` for the Windows partition. Run P0 to P2 there, or install the toolchains here first. Use the public MIT sample only; private .rvt sets stay private (counts only in any repo). Credit RvtIO and rvt-rs.
**Acceptance wording:** a rung PASSes only when both readers agree and the numbers are printed from the readers; otherwise PARTIAL with the failing item; nothing judged = INCONCLUSIVE.

### 8. FIRST RAW-WRITE RESULT, 2026-12-18 ("IFC-driven re-placement", rung P2-lite; NOT creation)
Owner: "do a raw write best to our notes and then open as rvt in Modeller"; the multi-format open/save capability is the reason it matters.
**What was done (all offline, public MIT sample `2024_Core_Interior.rvt`, no Revit, no network: RvtIO ran through `rvtio_nonet.sh`, 0 sockets):** four existing columns (ids 20391, 20381, 20375, 63298) were moved by the lane's tuple writer (`w_rvt_move_learn.py --tuples`, chained) to positions taken from four Civil Works IFC beams (centres from `CivilWorks.db`, metres x 3.28084 = feet; deltas 90 to 1,150 ft). Output `~/revit_open_test/poc_ifc_driven/CivilWorks_IFC_driven_poc.rvt` (sha256 9ae7b85b...cded), plan and scripts beside it.
**Honest label:** the file carries the sample's own 1,056 elements; only four positions changed. No element was created, no IFC geometry was written. It shows the write path and the IFC-to-position mapping, not an IFC-to-.rvt conversion.
| Reader | Result |
|---|---|
| rvt-rs (`rvt-elements`) | 4/4 columns at the IFC-derived target, max error 5e-10 ft; 1,056 elements before and after, same ids; 0 other element locations changed; 0 parameter differences |
| Modeller (the real page, `__openRvt`, headless, its own building DB) | opened clean, 834 elements both before and after; 4/4 columns moved exactly as planned (max error 0.0000 m, e.g. +310.338, +27.386, +42.210 m); column sizes unchanged (size_same = true) |
| RvtIO (pinned, no-network; `--full-json`) | reads the file, no error; 26,562 element records before and after; **exactly 4 records differ** (the four columns): `BoundingBox` x,y centre + base z = the IFC-derived target, max error 5e-10 ft, sizes unchanged. (Its CSV, per-element quantities, is identical, as expected for a move.) Its IFC export does NOT show the move: the IFC takes these columns' geometry from elsewhere, so an IFC-based comparison is the wrong ruler; the JSON is the right one. My first reading of this as a failure was my comparison error (centre vs base z), corrected |
**Verdict by the lane's own standard (our reader + an independent RvtIO check): PASS for the positions** (three readers: rvt-rs, the Modeller, RvtIO JSON). Revit has not opened it (out of scope). Both independent readers read the header box cache (lane caveat: only Revit can confirm the record bodies), and this is a re-placement of four existing elements, not creation.

### 9. STUDY: what stands between IFC / the SQLite building DB and a real .rvt (from the lane's own artifacts, 2026-12-18)
Sources: RVT_LANE.md (placement found, insert second look, forensic leads), the writer table, the files above. Each item says what is KNOWN, what is OPEN.
| # | Issue | Known | Open / next measurable step |
|---|---|---|---|
| I1 | **Insert** (a new element id) | The public writer replaces existing records only. Insert second look: **no usable leftover slot** in the public file: 22,485 ids have a channel-101 chain record, 154 have no `ElemTable` row, and those are small link / symbol records (193 to 241 bytes) with no channel 102 / 103 record to replace. A real insert needs an operation that ADDS a record | A Revit-made save appends **one new partition** and updates `ElemTable`, the increment table, `History`, `Latest` (lane forensic lead 2). **Research path:** write the new element's cloned record bodies into a NEW `Partitions/N` stream with the container-level writer (rvt-rs `rvt-write`, byte-preserving stream writer) plus an `ElemTable` row (paged-stream edit works, as the delete probe shows). Measure: both readers list the new id. Our in-place edits already leave `ElemTable` / increment table / `History` stale and Revit 2026 still opened the earlier edited file: stale bookkeeping was tolerated once |
| I2 | **Body semantics** (which bytes are placement / profile / parameters) | Placement = absolute coordinate copies (learned per layout group by the writer, 90 % of Revit's own shifts explained); column 20391 passes every reopen check | Per class and per layout: not general. A clone-insert only needs the **same layout** as the template element, so P1 and P2 can reuse learned offsets; an arbitrary class does not |
| I3 | **Geometry from an IFC mesh / SQLite `component_geometries`** | Our DB holds meshes (vertices, faces). Revit stores parametric elements (extrusions, family type geometry); a free mesh would be a direct-shape style solid whose byte encoding is not located | Locate the solid encoding by observing owned files (lane boundary lines). Until then: instances of types the template already holds (the family supplies the shape); report "shape not carried" per element |
| I4 | **Types and families** | An instance needs its family symbol (type) record in the file | The template file must already carry the needed types (or a type clone is a second insert); map IFC class + type name to a template type, else refuse that element and count it |
| I5 | **Units, frame, levels** | Revit internal units are feet; positions are absolute copies; our DB is metres with a georef offset; elements belong to levels / hosts | Fix a frame rule (the PoC used metres x 3.28084, local frame); level / host association is OPEN: a clone keeps the template's level |
| I6 | **Identity** | `ElemTable` ids, sentinel ids inside records (the record's own id slot holds `0xffffffff` on many records; id comes from the enclosing record or `ElemTable`) | New id allocation rule + a table of `IFC GlobalId -> Revit id` (the Modeller already keeps `element_source_id`) |
| I7 | **Does Revit accept it** | A re-save by Revit 2026 of an edited public file passed; positions written by the tuple writer have NOT been opened in Revit (owner: no more visits) | Out of scope by owner's rule; each claim stays "two readers agree", never "Revit opens it" |
| I8 | **Sources of truth for SQLite DB to RVT** | DB tables: `elements_meta`, `element_transforms` (centre, bbox), `component_geometries`, `element_psets`, `element_source_id` (tag = Revit id for opened .rvt) | A `change file` already exists for .rvt-opened buildings (`rvt_delta.js`); an IFC / SQLite-only building has no tags, so the first export step is the id and type mapping of I4 / I6 |
**Order the study recommends (all offline, public sample, counts only):** (1) clone-insert ONE element into a NEW partition and read it with both readers (I1); (2) N clones at IFC positions (P2); (3) type mapping table IFC class + type name -> template type, with refusal counts for the whole Civil Works model (I4: how many of the 19,892 elements could be placed at all); (4) only then geometry (I3). Step (3) can be measured NOW without any writing: it tells the owner what share of a real model a template-based export would carry.

#### 9.1 Measured now: how much of the Civil Works model a TEMPLATE-BASED export could place (step 3 of the order above; no writing)
Template = the public MIT sample `2024_Core_Interior.rvt` (the only file the study may use). Its element classes (rvt-rs census, 1,056 records): Wall 360, Column 256, Door 132, Room 116, Floor 99, Material 86, Window 6, BuildingPad 1. It holds **no** structural-framing instance, no pipe, no pipe fitting, no railing, no generic model / direct shape.
Civil Works classes: IfcBuildingElementProxy 15,390 (generic) · IfcBeam 1,851 · IfcPipeSegment 1,355 · IfcPipeFitting 707 · IfcSlab 587 · IfcRailing 2 (total 19,892). The classes the writer has a learned or proven placement layout for are Column and Wall; the model has neither.
**Result: 0 of 19,892 elements could be placed by cloning from this template** (slabs map only to Floor, whose footprint is a sketch profile the writer cannot edit). A usable template for this model must be made in Revit and carry at least one instance of each needed class (structural framing, generic model, pipe and fitting, railing, floor), each in a layout group the writer can learn (3 or more similar instances). That is the honest first requirement of any IFC / SQLite DB to .rvt export, and it can only be met on a Revit machine; not pursued (concept-only, owner).

## Where the detail lives (read these, do not copy them here)

| topic | section |
|---|---|
| what the reader gets right / wrong, per class | MODELLER_MASTER §RVT-BRIDGE + RESULT |
| in-tab memory, the Viewer trial | §RVT-WASM-MEM + §RVT-OPEN-VIEWER |
| the local instrument, size tiers, the Vault dialog | §RVT-VAULT-HELPER |
| family parameters in the .rvt | §RVT-PARAM-CENSUS |
| write-back routes, A0 study | §RVT-WRITEBACK-STUDY (+ A0 STEP 1, BYTE-PATTERN PAIR, ⛔ BLOCKED → unblocked) |
| page seals, the one-value proof, RvtIO's check | §RVT-PAGE-HANDLER + RESULT |
| the change file + add-in spec | §RVT-ROUNDTRIP-B (B1–B7) |
| rvt-rs vs RvtIO, one ruler, set 1 | MODELLER_MASTER §RVT-READER-COMPARE |
| the RvtIO no-network wrapper | §RVTIO-NONET (this file) |
| 4D / 5D data in .rvt | §RVT-4D5D-CENSUS; the referee: 4D_MODEL_INTEGRITY §Q.69 |
| the comparison map + the gap chart | MODELLER_MASTER §VS-REVIT (consolidated 2026-12-15); `scripts/film_long_march_roadmap/revit_gap_chart.py` |
| films | FILM_REVIT_LONG_MARCH: PART VII storyboard / build result, SERIES ROADMAP |
| guides | `docs/BIMUserGuide.md` (Open a Revit .rvt file), `docs/RvtWriteBack.md` |
| parity denominator, control table, feedback intake, proof ladder L1-L6 | §RVT-PARITY (this file) + its RESULT blocks (step 1-3, W-RVT-L2-HEADER, -L2-CHAIN, -OFFSET-REFS, -H1-COPIES, -H2-BODY / -H2-LOCATE, the RvtIO container FINDING) |

## Tools and caches (this machine)

- Reader: rvt-rs v0.29.0 @ 4980cbe, built from source, `~/.cache/rvt_bridge/src/rvt-rs/target/release/` (`rvt-ifc`, `rvt-elements`,
  `rvt-info`, `rvt-dump`, `rvt-write`). Supply-chain read done (no network code; runs logged under strace).
- RvtIO @ 14db78c (MIT), built from source with the .NET 10 SDK (`~/.dotnet`, 8 and 10 side by side):
  `~/.cache/rvt_bridge/src/RvtIO/src/RvtIO.Cli/bin/Release/net8.0/RvtIO.Cli` (`save-as <file> --check`). Network = one local socket only, and NONE through the wrapper: **run it only via
  `scripts/rvt_bridge/rvtio_nonet.sh`** (§RVTIO-NONET).
- Scripts (this repo, counts only): `scripts/rvt_bridge/` — `w_rvt_bridge.py`, `w_rvt_extra.py`, `w_rvt_expect.py`, `w_rvt_place.py`,
  `rvt_pages.py` (the ONE page-seal owner), `w_rvt_page_codec.py`, `w_rvt_pages_verify.py`, `w_rvt_a0_verify.py`, `a0/`,
  `w_rvt_4d5d_census.py`; `scripts/probe_4d_rvt_referee.py`.
- Private runs and file lists: `~/.cache/rvt_bridge/runs/` (`set1/`, `set2/`, `a0/`, `4d5d/files.txt`, `4dref/`, `params/`; 2026-12-17: `cap/`, `l2/`, `l2chain/`, `h1/`, `offrefs/`, `h2body/`, `h2loc/`), the shareable test files `~/.cache/rvt_bridge/share/` and `~/revit_open_test/`,
  public files `~/.cache/rvt_bridge/public/magnetar/`. Film sources: `~/.cache/film_vault/`.
- Credits in every guide and film that uses them: RvtIO (mahach666, MIT), reviter, rvt-rs (Apache-2.0).
