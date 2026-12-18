<!-- Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT -->
# ⚠ DO NOT REMOVE — LARGE RVT: how BIM-OOTB handles a big Revit file, what is built, what is planned

```
SCOPE: .rvt files over the browser limit (> 160 MB), up to the 1 GB+ models of real projects: how they open, how the SQLite twin stays in
step with the file, how an edit goes back into Revit, and the roadmap for speed. A compact, consolidated spec: the measured detail stays in
the sections linked at the end, never re-copied. Owner of the lane: prompts/RVT_LANE.md (this file is its large-file chapter).
Counts only for the team's private .rvt sets. Read the log after every run; a verdict that judged nothing is INCONCLUSIVE.
Written 2026-12-18 (owner: "write a more compact consolidated spec that we already done for such ... name a roadmap that hasn't landed").
```

## 1. The rule today (as BUILT; code read 2026-12-18, bim-ootb @98e227b2)
| file | ≤ 100 MB | 100 MB – browser limit | above the browser limit |
|---|---|---|---|
| **.rvt** (limit 160 MB = the largest file the tab read within budget) | read in the tab (wasm reader) | **Viewer:** the local instrument if it answers, else a dialog (install it, or Continue in the browser) · **Modeller:** the tab, no dialog | **Viewer:** the local instrument only (*"Definitely cannot hide in vault. Install local instrument."*) · **Modeller:** REFUSED (no instrument route yet: roadmap R1) |
| **.ifc** (limit 900 MB) | imported in the tab | the same dialog; the instrument converts .rvt only, so an IFC continues in the browser | warning "may import partially" (wasm32 4 GB); no machine-side conversion yet (roadmap R4) |
The imported building DB is kept in the browser (IndexedDB) under the FILE NAME (`common/import_key.js` R1), except a DB over 400 MB, which is not cached (`§CACHE_WRITE_SKIP_TOO_LARGE`). Correction of a common reading: there is no "> 160 MB IFC → IndexedDB, above that → convert to a local SQLite DB on the machine" rule in the code; the 100 / 400 / 900 MB thresholds above are the real ones, and machine-side IFC conversion is only planned.
Code: `viewer/rvt_open.js` (tiers, dialog), `modeller/rvt_params.js` `open()` (`RVT_MAX_BYTES`), `viewer/scene.js` `_openIfcFiles`, `tools/rvt-vault/` (the instrument).

## 2. DONE (measured)
1. **The ceiling is wasm32, not a setting:** in the tab, a 160 MB file read at 2.2 GB peak, IFC equal to the native reader on 8 / 8 files; the 1.1 GB file stopped at the 4 GB wasm address space. Natively the same reader reads it.
2. **The local instrument `rvt-vault`** (Rust, the same pinned reader rvt-rs 0.29.0, 127.0.0.1:47800 only, origin allow-list, keeps nothing): the Viewer opened the 1.1 GB file in **115 s** (instrument 107.5 s, instrument peak 7.2 GB, tab peak 1.4 GB), IFC parity EQUAL, 2,098 rows in the DB. Pre-release `rvt-vault-v0.2.0-rc.2`; no full release yet (roadmap R5).
3. **Write-back on the instrument** (`POST /v1/apply`): the Modeller's change file + the original .rvt bytes → RvtIO writes the parameter edits into a COPY (no network, checked), SHA-256 guard against the wrong base, cloud / workshared files refused with a plain reason and left untouched. Proven on a 33 MB public file (Revit 2026.1 opened it, Marks 6 / 6) and the refusal on a 160 MB team cloud file.
4. **Licensed-user affirmation box** before any .rvt read or write, once per browser storage, fails closed (bim-ootb #4067).
5. **Where the 1.1 GB file's time goes (2026-12-18, this machine, native reader; logs `~/.cache/rvt_bridge/runs/bigspeed/`):**
| step | seconds | peak memory |
|---|---|---|
| file identity (release, document GUID, save counter, workshared) | 1.2 | 1.1 GB (reads the file) |
| class list | 0.7 | 1.1 GB |
| **element scan, counts only** | **128.9** (127 s of it one "partition-scan" pass) | **7.4 GB** |
| element scan, full | 139.4 | 7.4 GB |
| IFC export (earlier run) | 104–108 | 7.2–7.4 GB |
| the page's import of the IFC | ~8 | tab 1.4 GB |
   **What the file holds:** 1,072 MB of its 1.1 GB is 877 `Partitions` streams (largest 239 MB); they decode to only **3,192 elements** (2,098 reach the DB). **A big .rvt is not a big model:** the cost is wading through the stored partition data, single-threaded, not geometry and not IFC writing. So "boxes first" on the CURRENT reader would not be faster: the boxes come out of the same 127 s scan.

## 3. The twin (file ⇄ SQLite DB ⇄ op-log ⇄ change file), and where it breaks at size
**Design (built):** the .rvt is converted ONCE into the SQLite building DB (`element_source_id.tag` = Revit ElementId; pset `RvtSavedParameters` = Mark / Comments); every edit is a signed op-log row (`GEOM_PARAM rvt.*`, `expect` = the reader's value); Save back builds a change file keyed by ElementId and the instrument PATCHES the user's original .rvt into an edited copy. The .rvt is never regenerated from SQLite (Revit creates, we maintain: decision 10; a template-based export could place 0 of 19,892 Civil Works elements).
**Gaps at > 160 MB (measured by code read):** (a) the instrument route carries the IFC only: no Mark / Comments, no file identity (`§RVT_SAVED_PARAMS skipped reason=helper_route`); (b) the Modeller has no instrument route; (c) Save back needs the original bytes in the tab (an ArrayBuffer copy of the whole file); (d) the cache key is the file NAME: re-picking the same .rvt converts it again (108–129 s), and a newer save with the same name would meet a stale cached DB.

## 4. ROADMAP (planned here, NOT landed)
| # | item | state | what it changes |
|---|---|---|---|
| **R1** | **§RVT-BIG-TWIN:** instrument `POST /v1/convert-twin` (one open: IFC + identity + SHA-256 + saved Mark / Comments; crate 0.3.0); page `viaHelper` shared by Viewer and Modeller (existing `pick` + `inject`, no second injector); Modeller routes > 100 MB to the instrument; `source.bytes` = the picked File (disk-backed, no copy) | instrument side BUILT + unit test 1 / 1 (branch `feat/rvt-big-twin`, not merged); page side + witness W-RVT-BIG-TWIN B1–B6 next | closes gaps (a)(b)(c); a 1 GB file opens in the Modeller with the twin whole |
| **R2** | **Convert once, keyed by the file's identity:** key = document GUID + save counter (+ SHA-256 when known) instead of the name; re-picking an unchanged .rvt opens the cached DB with no conversion; a changed save converts again | spec only (this file) | the 108–129 s is paid once per Revit save, not per open; closes gap (d) |
| **R3** | **Faster first open (boxes first):** a lean instrument pass that reads only what the Viewer's existing `§BBOX_EARLY` placeholders need (id, class, level, header box) into a meta DB, painted first, the full geometry filling in after. Precondition, MEASURED first: is the scan bounded by decompression (parallel per partition stream: 20 cores here) or by the reader's single pass; does the element table point at the partitions that hold the LATEST copies, so older increments can be skipped | NOT yet measured: a first decompression-only probe (Python, 2026-12-18) was too slow to be a bound and was discarded; the measurement needs a native tool. Then an owner decision | first picture in seconds instead of ~2 min, IF the measurement allows it |
| **R4** | **Stage 2 of the instrument** (§RVT-VAULT-HELPER): the instrument writes the Viewer DB on the machine itself and serves its geometry by range requests (`viewer/lib/httpvfs.js`, already used for URL-served DBs); also the route for IFC over 900 MB | specified 2026-12-15, never built | the tab no longer holds the whole DB: memory follows what is on screen |
| **R5** | Release the instrument (Windows / macOS / Linux binaries from a tag, SHA-256, README), RvtIO bundled; no-network contract on Windows / macOS | rc.2 pre-release only; promotion = owner call | real users can install it |
| **R6** | Browser-side scale (owned by `docs/BrowserScaleBenchmark.md` §SCALE): OPFS-paged SQLite for local / imported DBs, evict-behind for off-screen geometry | listed there, not built | the 4 GB wasm DB ceiling and heap growth stop being the limit |

## 5. Against Revit itself (owner 2026-12-18: *"we lose out to Revit for speed and scale ... can our occlusion feature and any other strategy beat that?"*)
- **Not measured:** how long Revit takes to open this 1.1 GB file. No number is claimed for Revit (no Revit on this machine; owner: one Revit visit left, for the move proof).
- **Occlusion does not address the bottleneck.** It cuts DRAW work (dlod_nav OCCL, above 20k elements); draw is already cheap (~6 ms a render pass for 22 M vertices on the RTX 4060 laptop, PERF BUDGET). The binding limits are (1) the first conversion of a big .rvt (§2.5: ~2 min, one pass) and (2) memory in one tab (heap ≈ 0.17 GB per million vertices; wasm32 4 GB for the DB). This 1.1 GB file is SMALL by those measures (3,192 elements, tab 1.4 GB).
- **Where the browser route can win, by design:** convert once and reopen from the DB (R2), boxes first (R3), only what is on screen in memory (R4 / R6), and the lighter work on other devices (decision 10: a phone edits through a small signed change file, never the 1 GB file). **Where it loses today:** the first open of a big .rvt, and phones (~0.6 GB a tab, unverified).

## 6. Owner questions (one at a time)
1. **(open)** *"Should we convert it first to SQLite DB and then rewrite back a RVT copy when interoperating back to Revit?"* — Measured answer: that IS the built design (§3: convert once, edit the DB, PATCH the original into a copy; never regenerate the .rvt). What is not yet done is making "once" true (R2: key by identity, not by name). **Recommended next detail:** R2, keyed by document GUID + save counter. To decide: where the converted DB lives for a 1 GB model, in the browser (IndexedDB, as now) or beside the .rvt on the machine (R4).

## Where the detail lives (bim-compiler unless marked)
`prompts/MODELLER_MASTER.md` §RVT-BRIDGE RESULT (reader fidelity), §RVT-WASM-MEM + §RVT-OPEN-VIEWER (tab ceiling), §RVT-VAULT-HELPER (instrument, tiers, Stage 2), §RVT-ROUNDTRIP-TOUR T-G5 / T-G6 (apply, Save back) · bim-ootb `prompts/RVT_LANE.md` §RVT-BIG-TWIN (R1 spec + witness), decisions 1–10 · `docs/BrowserScaleBenchmark.md` §SCALE + THRESHOLD (browser memory) · logs `~/.cache/rvt_bridge/runs/{bigspeed,witness_rvt_vault_B.log}` (private, this machine).
