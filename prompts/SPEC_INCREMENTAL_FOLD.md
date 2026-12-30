# ⚠ DO NOT REMOVE — SPEC_INCREMENTAL_FOLD: an edit re-derives only what it touches (event-sourced fold)

```
SCOPE: the Modeller's edit path — chain check (kernel_ops.js / bonsai_oplog.js) and scene fold (bonsai_kernel.js,
bonsai_kernel_worker.js). Levers 1 and 2 of BIMCompiler prompts/MODELLER_MASTER.md §AUTHOR-FEASIBILITY RESULT,
plus the §4 exploration the owner asked for. SPEC ONLY: nothing here is built yet. Read the log after every run.
Owner, 2026-12-11: "Why must it recall its whole history during an edit? Why can't it fold as we understand
event sourcing?" … "yes, spec both levers and explore ways to manage ops on canvas - how objects are linked or
positioned perhaps dynamically or separation between what is in data and on screen."
```

## §0 Measured baseline (bim-ootb main `8ba2d4ca` / `827332c1`, real Open path, headless swiftshader)
Source: MODELLER_MASTER §AUTHOR-FEASIBILITY RESULT (`§AF-*` lines) + the pre-spec probe below (`§IF-*` lines).
Probes: BIMCompiler `scripts/modeller_probe/`; logs `~/.cache/author_feas/`.
| | Duplex (233 ops) | SampleCastle (3,296) | Terminal (35,553) |
|---|---|---|---|
| one GEOM_MOVE, wall time | 1.46–1.63 s | 1.9–2.0 s | 4.7–7.1 s |
| of which full chain verify | 12–16 ms | 1.18–1.20 s | 1.75–2.09 s |
| of which scene re-fold | 1.37–1.53 s (worker seeds) | 142–188 ms | 2.4–4.1 s |
| worker shapes rebuilt / tessellated on a warm fold | 0 / 0 | 0 / 0 | 0 / 0 |
| clear the group, front-first (today) vs back-first | 0 ms | — | **504 ms vs 37 ms** |
| materials in the scene | 196 (one per mesh) | — | **35,552 (one per mesh)** |
| GPU geometries after 3 re-folds | **199 → 983 (+784, never disposed)** | — | VACUOUS (3: the group was not drawn in that view) |
| view-state re-apply (`decor.reapply`) | 3 ms | — | 9 ms |

Two of these are plain defects, not design: removed meshes are never disposed (GPU geometry grows on every re-fold, Duplex
+784 after 3), and `while (g.children.length) g.remove(g.children[0])` (`bonsai_kernel.js` foldChainToScene) removes from
the front, so each removal shifts the whole array (504 ms on Terminal).

## §1 The model in event-sourcing terms (what we already have, what we do not use)
| event sourcing | ours | file |
|---|---|---|
| event | a signed `kernel_ops` row | `kernel_ops.js` commitGroup |
| event store | `kernel_ops`, append-only, hash-chained; undo flips `undone` (not hashed) | `kernel_ops.js` `_canonical` |
| aggregate | a **feature**: featureId = id of the row that created it (an INSERT or a leaf solid) | `bonsai_oplog.js` `_geomOps` |
| projection | the scene group (host side) + the worker's solids | `bonsai_kernel.js`, `bonsai_kernel_worker.js` |
| snapshot | the worker's `shapeCache`/`meshCache` keyed by op_hash (prefix-immutable) | worker `buildSolids` |
| apply(event) | **missing** on the host: every non-leaf change clears the group and replays every row | `foldChainToScene` "replay = clear then re-fold" |

**The rule this spec adds:** every row names, from its own fields, the features it touches (its *touch set*). A change
re-derives only the touched features, each from ITS OWN rows. The whole-log replay stays as the oracle (§3.6) and as the
path for open / reload / import.

## §2 Lever 1 — V-INCR: check only the rows added since the last check
**Today:** `commit`, `commitGesture` and (unless opted out) `commitSeedGroup` call `KernelOps.verifyChain(db)`, which
re-hashes every row from genesis and yields a frame every 1,500 rows. Rows that already passed cannot change through the
commit path: each row's hash covers its predecessor's hash, and commitGroup only appends.
**Change:**
1. `KernelOps.verifyFrom(db, trusted)` with `trusted = {id, hash}`: (a) anchor check, cheap: the row `id = trusted.id`
   still carries `op_hash = trusted.hash`, and `COUNT(*) WHERE id <= trusted.id` equals the count recorded with it;
   (b) hash-check only rows `id > trusted.id`, chaining from `trusted.hash`, with the same group-torn rule and signature
   check as `verifyChain`. Returns the same shape plus `{from, rows}`. Logs `§KRN_CHAIN verifyFrom fromId=<id> rows=<n> ok=<bool>`.
2. `oplog._verified = {db, id, hash, count}`: set only by a passing full `verifyChain` or `verifyFrom`; dropped whenever
   `this.db` is replaced (`_ensureDb` load, `setModelKey`, `reload`, `importBytes`, `clear`) or after `sealChain`/compact.
3. commit / commitGesture / commitSeedGroup call `verifyFrom` when `_verified.db === this.db`, else the full check.
4. **Full check stays on:** open/restore, reload (another surface wrote the shared store), importBytes, export, the
   explicit `oplog.verify()`, and an **idle full check**: after a commit, a debounced (2 s) `requestIdleCallback` runs
   `verifyChain`; pass → `§KRN_CHAIN idle verify OK len=…`; fail → `§KRN_CHAIN_IDLE_FAIL brokeAt=…`, a toast, and every
   later commit is refused until reopen (the same refusal a failed commit verify gives today).
**Scope, stated so it is never hidden:** a payload change to an OLD row, made outside commitGroup inside the same tab,
is caught by the next idle check or the next open, not by the commit itself. The in-tab writers of `kernel_ops` must be
listed at implementation by grep (known today: commitGroup INSERT, `_setUndone` UPDATE of `undone`, sealChain); any
other writer found must drop `_verified`.
**Witness W-VERIFY-INCR** (issue: "every commit re-hashes the whole chain: 1.2 s on SampleCastle, ~2 s on Terminal"):
- V1 RED on main: a GEOM_MOVE commit on Terminal logs a full verify, `len=35553`. GREEN: logs `verifyFrom rows=1`, verify
  part ≤ 50 ms (timed by the same wrapper as the §AF probe).
- V2 tamper an old row (`oplog.tamperFirstGeom()`, `bonsai_oplog.js`; no witness calls it today) then commit: the commit passes (the stated scope), the idle check fails within
  its debounce + 5 s, and the next commit is REFUSED. Asserts the scope rather than hiding it.
- V3 the existing signed/tamper witnesses (W-BONSAI-SIGNED, W-CHAIN) run unchanged and stay green (they use the full check).
- V4 after `reload()`/`importBytes()`, the first commit logs a FULL verify (`_verified` was dropped).

### §2 RESULT 2026-12-11 (bim-ootb, branch feat/verify-incr; V-INCR built, witnessed, nothing else of the spec started)
**Built.** `KernelOps.verifyFrom(db, trusted)` (`kernel_ops.js`, exported next to `verifyChain`): anchor check (row `id` still
carries `op_hash`, `COUNT(id<=id)` unchanged) then hash + signature check of rows `id > trusted.id` only; logs
`§KRN_CHAIN verifyFrom fromId=<id> rows=<n> ok=<bool>`. `verifyChain` behaviour is unchanged: it gained one additive field
(`lastId`, the anchor to resume from) and its group-torn verdict moved into `_failVerdict`, which `verifyFrom` shares (same text,
same logs: one rule, not two copies). `bonsai_oplog.js`: `_verified {db,id,hash,count}` set only by a passing full verify or
verifyFrom; `commit` / `commitGesture` / `commitSeedGroup` go through `_verifyAfterCommit` (verifyFrom when `_verified.db === this.db`,
else the full check; a verifyFrom that does not pass falls back to the full check so the verdict a caller sees is the one it saw
before); a debounced (2 s) idle FULL check (`requestIdleCallback`, `setTimeout` fallback) logs `§KRN_CHAIN idle verify OK len=…` or
`§KRN_CHAIN_IDLE_FAIL brokeAt=… why=…`, shows a toast and sets `_broken`; the three commit paths then THROW
(`commit refused: … reopen the model`) before writing anything. Dropped (`_dropVerified`, logs `§KRN_CHAIN verified-point dropped`):
`_ensureDb` load, `setModelKey`, `reload`, `importBytes`, `clear`, and `Bonsai.exportDb` before its `sealChain`.
Spec ambiguity resolved, stated: §2 item 4 says a refusal "the same as a failed commit verify gives today"; today a failed commit
verify does NOT refuse (the row is appended and the caller gets `verify:false`). The idle-fail refusal is therefore a throw before
`commitGroup`, the same shape as the existing `commitGroup rejected` throw.

**Writers of `kernel_ops` found by grep over `modeller/` + `common/`** (2026-12-11):
`kernel_ops.js` `commitGroup` INSERT (callers: `bonsai_oplog` commit/commitGesture/commitSeedGroup, `bom_tree_outliner.js:71` on the
oplog db, `team_sync.js:221/228` on its OWN scratch db that `importBytes` then replaces) = append only, covered by verifyFrom
(it checks every row after the anchor, whoever wrote it); `sealFrom`/`sealChain`'s `UPDATE prev_hash/op_hash/sig` (`sealFrom` inside
commitGroup = append; `sealChain` only from `Bonsai.exportDb` `modeller.html:3837` and kernel_ops' own `_persistToIdb` = whole-log
re-seal, now drops `_verified`); `_setUndone` `UPDATE undone` (`bonsai_oplog.js`; `undone` is not hashed, keeps `_verified`);
`team_sync.js:230/233` `UPDATE user_tag/undone` on the scratch db only; `kernel_ops.js` `commitOp` INSERT, `undoOp`/`redoOp`
UPDATE undone, `compact` DELETE/UPDATE = no caller on the oplog db in `modeller/` or `common/` (tests only);
`tamperFirstGeom` UPDATE parameters = the V2 test tamper, deliberately NOT dropping (it plays "a writer behind the chain's back").
`common/door/ledger_sign.js:184`, `common/door/object_cli.js:220` write other databases. No writer other than the ones above.

**Witness W-VERIFY-INCR** (`modeller/tests/witness_verify_incr.js`, real Open path, headless swiftshader, `BLDG=Terminal|SampleCastle`).
- RED on origin/main `4ea50bbbe` (the same witness file run in a detached worktree of that commit, before the change):
  Terminal V1a/V1b/V1c FAIL (`§KRN_CHAIN verify OK len=35554`, full verify 1532.5 ms inside the commit, no `verifyFrom`),
  9 PASS / 3 FAIL; SampleCastle V1a/V1b/V1c FAIL (`verify OK len=3297`, 827.9 ms), 9 PASS / 3 FAIL. The V1-idle/V4d/V2a-c claims
  print INCONCLUSIVE on main because that build has no `verifyFrom`/idle check (a claim about a feature the build lacks judges
  nothing).
- GREEN with the change: SampleCastle 17 PASS / 0 FAIL; Terminal 17 PASS / 0 FAIL (V1: `verifyFrom fromId=35553 rows=1 ok=true`,
  verify part 7.4 ms, tip equals a fresh full verify's tip; V4b/c: first commit after `reload()` and `importBytes()` = one FULL verify;
  V4d: next commit incremental again; V2: tamper -> commit passes (stated scope), idle check fails 3.0 s later with
  `§KRN_CHAIN_IDLE_FAIL brokeAt=1`, the next commit throws, no row appended).
- One correction the witness made to the spec text: V4a. The Open path's own seed commit (`commitSeedGroup`, verify on by default)
  runs a full verify, and with this change that arms `_verified`, so the first edit after Open is incremental on SampleCastle and
  Terminal (`record-at-open id=35552` on Terminal; main has no record and pays one full verify there, 1.5-2.0 s on Terminal);
  a full verify is the first commit only when no record exists (restored model, after reload/import). V4a asserts both cases
  from the record, it does not assume one.
- V3 (existing witnesses, unchanged): W-BONSAI-SIGNED PASS (`?signed=demo`, tamper caught); W-GESTURE-UNDO 9/0 (commitGesture path);
  W-E2E-OPLOG-CLEAR-IDB 10/0; W-E2E-OPLOG-LOAD-NO-AUTOSAVE 11/0; W-E2E-ANCHOR-SAVE-ROUNDTRIP 6/0 (exportDb/sealChain + importBytes);
  W-PUBLISH-MODELLER (importBytes + tamper) P0..P7 all green, its 600 s-per-arm mutation arms stopped by me (not run to the end).
  `bonsai_signed_live.js` hardcodes a worktree that no longer exists; run from a copy pointed at this tree.
  No node-level witness loads `modeller/kernel_ops.js` (the `W-CHAIN` hits are `erp/kernel_ops.js`, a separate file).
- Flake found, not mine: on a loaded machine (load average 12-18, a concurrent film encode) the Terminal open (`t.open`) intermittently
  seeded 0 ops for 90-900 s on UNCHANGED main as well (probe `ops=0` twice, witness `ops=0` once, all before the first edit of
  this change) and the same stall hit `witness_e2e_terminal_open` once on this branch (2 PASS / 5 FAIL, ops=0 at 90 s); its rerun passed 7/0
  (open 22 s, seed verify 1.3 s), and W-E2E-ANCHOR-SAVE-ROUNDTRIP's first run hit the same 0-op seed (`nothing authored`) and passed 6/0 on rerun.
  Probes that poll `oplog.length` during the seed make it worse (`_geomOps()` memo rebuilt per poll): witnesses here settle on the
  scene mesh count instead.

**Numbers** (same probe, `author_feasibility_probe.js`, `K=`, copied with its harness require pointed at this tree; logs in
`~/.cache/author_feas/vincr/`). Before = unchanged `4ea50bbbe`; after = this branch. The before/after fold and wall times move with
machine load (load average 11-18 on both sides), the verify column is the change:
| line | SampleCastle before | SampleCastle after | Terminal before | Terminal after |
|---|---|---|---|---|
| `§AF-EDIT` GEOM_MOVE wallMs / verify | 2578 / 1658 ms (full) | 886 / verifyFrom (not wrapped in that copy, 1.7 ms in the witness) | 6223 / 1970 ms (full) | 2349 / verifyFrom 8 ms |
| `§AF-DRAW-WALL#1` wallMs / verify | 1765 / 1496 ms | 224 / n/a | 2230 / 1760 ms | 521 / verifyFrom 7 ms |
| `§AF-DRAW-WALL#2` wallMs / verify | 1480 / 1293 ms | 179 / n/a | 1666 / 1255 ms | 476 / verifyFrom 7 ms |
| `§AF-CUT-NEW-WALL` wallMs / verify | 1760 / 1344 ms | 394 / n/a | 4342 / 1281 ms | 2249 / verifyFrom 6 ms |
`n/a` = no full `verifyChain` ran inside the edit (the probe copy used for SampleCastle wrapped only `verifyChain`; the Terminal run
also wraps `verifyFrom`). What is left of an edit is the scene re-fold (SampleCastle 187 ms, Terminal 1.7-3.5 s): lever 2.

**Left open / not done:** the idle check hashes the whole log on the main thread in 1,500-row slices (Terminal ~2 s of slices after
each edit burst, debounced; not measured for frame drops). Nothing of F-INCR, F0a-d or links was started.

## §3 Lever 2 — F-INCR: update only the touched features
### §3.1 Touch sets (read from the row alone)
| op_type | touches | from |
|---|---|---|
| GEOM_INSERT | itself | `id` |
| GEOM_EXTRUDE, _EXTRUDE_POLY, _SWEEP, _LOFT, _REVOLVE, _OPENING | itself | `id` |
| GEOM_WALL (SPEC_DESIGNER_PARITY.md §1, 2026-12-12) | itself; a worker solid (its footprint is resolved host-side by `wall_geom.js` and sent with the row, `Bonsai._resolveWall`), so the worker re-folds, op_hash-cached | `id` (`_touchHost` + `_WORKER_OPS`) |
| GEOM_PARAM (SPEC_DESIGNER_PARITY.md §3, 2026-12-12) | its parent (the edited leaf; it is not sent to the worker: the leaf goes RESOLVED with `_pk`, keyed `op_hash + ':p' + _pk`, and every later row writing that feature re-keys after it) | `P.parent` (`_touchHost` + `_WORKER_OPS`) |
| GEOM_TYPE, GEOM_TYPE_OVERRIDE (SPEC_DESIGNER_PARITY.md §4, 2026-12-12) | every instance of the type (`Bonsai.types` — the types' own index, built from `typeRef` + GEOM_RETYPE rows; an undone type row reads the instances the remembered projection had). Drawn instances are worker leaves re-keyed by their `:p` digest (the type's values are in it) | `P.parent` (override) / `id` (type) → `designer_param.js touchOf` |
| GEOM_RETYPE (§4) | its parent | `P.parent` |
| GEOM_LEVEL (SPEC_LEVELS_JOINS.md §1, 2026-12-13) | nothing (a definition row: it draws nothing; the elements of its gesture touch themselves) | — |
| GEOM_LEVEL_SET (SPEC_LEVELS_JOINS.md §1.3) | path `z`: what stands on the level (rows recording `level`: `level_geom.js touchOf`) + each one's ride closure (the relation index, as a derived host move) + the walls whose top is up to it; path `name`: nothing. The fold moves them through `_rideExpand` (one virtual GEOM_MOVE per member, keyed `op_hash` + member id); an undone row reads the same sets | `P.parent` → `level_geom.js touchOf` (not loaded → full replay) |
| GEOM_MOVE, _ROTATE, _SCALE | its parent | `P.parent` |
| GEOM_CUT, _FILLET, _SHELL, _OFFSET, _FILLET_VARIABLE, _CHAMFER_DIST_ANGLE, _DRAFT | its parent, **and the parent changes render path** (a cut insert is promoted to a worker solid, `_computeSeeds`) | `P.parent` |
| GEOM_CUT_MOVE, _CUT_RESIZE | the parent of the cut it names | `P.cutId` → that row's `P.parent` |
| GEOM_ARRAY | its parent, which is replaced by `arr:<id>:<i>` features | `P.parent` |
| GEOM_GRID_MOVE | every `P.commands[].featureId` | `P.commands` |
| GEOM_ROOM_MOVE | every `P.members[].featureId` | `P.members` (`bonsai_roommove.js` accumulate) |
| delete (history entry, not a row) | the feature + the rows it undoes | `deleteFeature` → `_setUndone(ids)` |
**Fallback rule:** an op_type not in this table, or a row whose touch set cannot be read, makes that change take the full
re-fold and logs `§FOLD-INCR-FALLBACK op=<type> reason=<…>`. Never a guess.

### §3.2 What changed
- commit / commitGesture: the new rows.
- undo / redo / delete / `setUndone`: the rows whose `undone` flipped.
- scrub from cursor a to b: the rows between a and b.
`touched = ∪ touch(row)` over the changed rows; for a promotion change (a first cut on an insert) the feature moves from
the host path to the worker path, and is in `touched` like any other.

### §3.3 Re-derive one feature from its own rows
The projection keeps `fid → {mesh, key}`, where `key` = the ordered list of (id, op_hash) of the ACTIVE rows touching that
fid, plus the cut-move overrides that reach it. For each fid in `touched`:
- host path (an un-promoted INSERT): `foldInsert(op, net moveBy for fid, gridBy for fid)`: the same accumulation code,
  run over this fid's rows only.
- worker path (a leaf solid or a promoted insert): send the worker this fid's creating row + the rows touching it + its
  seed only; the worker answers with that fid's mesh only.
- the new key equals the old → keep the mesh object (identity preserved); else replace it in the group, **dispose the
  old geometry and material**, update `_byFid`.
- the fid is no longer active (undone insert, deleted) → remove + dispose.

### §3.4 View state
`bonsai:refold` gains `detail.fids` (the replaced/added features; absent = full fold). `decor.reapply(src, fids)` passes
the list to each registered function; one that cannot scope itself re-applies to all (they are cheap: 9 ms on Terminal).

### §3.5 Rides along (measured defects, smallest first, also fix the full path)
- F0a dispose geometry + material of every removed mesh (Duplex +784 GPU geometries after 3 re-folds).
- F0b clear the group back-first (Terminal 504 → 37 ms).
- F0c worker: cache layered seeds by content (Duplex ~1.4 s per fold, lever 3), and key the cut-move suffix per PARENT,
  not per fold (`buildSolids`: today any cut-move re-keys every cut in the building; the Duplex slide's 5.5 s).
- F0d worker: post back only meshes whose hash changed since its last post (today every worker mesh is cloned and sent
  on every fold).

### §3.6 Witnesses
- **W-FOLD-INCR-PARITY** (issue: "an incremental fold may silently diverge from the replayed truth"). On Duplex,
  SampleCastle and Terminal, a script of REAL gestures: move, rotate, grid stretch with riders, room move, cut, slide a
  door with its hole (cut-move), insert-with-opening, delete, undo, redo, scrub back and forward. After every step,
  compare the incremental scene against a full re-fold (`?fold=full` switch, same build): same fid set; per fid the same
  vertex count, position-buffer hash, world AABB (≤1e-6), visible flag, colour. RED control: a build whose GRID_MOVE
  touch set drops `commands` riders must FAIL (proves the witness can see a wrong touch set). A step with `touched=0`
  prints INCONCLUSIVE, never PASS.
- **W-FOLD-INCR-COST:** each step logs `§FOLD-INCR touched=<n> rebuilt=<n> kept=<m> ms=<t>`; claim: one GEOM_MOVE on
  Terminal ≤ 0.3 s end to end with lever 1 in (measured by the §AF probe wrappers), and `kept` = scene size − touched.
- **W-FOLD-GPU** (F0a): `renderer.info.memory.geometries` is flat across 3 re-folds of Duplex (today +784). VACUOUS if
  the group was not drawn (Terminal read 3 in that view).

### §3.7 Build order (each step lands green on its own)
1. V-INCR (lever 1) — independent, smallest.  2. F0a + F0b.  3. F-INCR host path (all-insert buildings: SampleCastle,
Terminal).  4. F-INCR worker path + F0c + F0d (Duplex, cut/slide).  Every step ships with its witness; parity before speed.

## §4 Exploration — managing ops on the canvas (owner asked). Proposals only; the owner picks.
**What the code does today, read from it:**
- **Data vs screen is separated in principle:** the signed log is the only truth and a mesh carries only its featureId.
  In practice, VIEW state (selection tint, hidden, dim, x-ray, shadows) is written onto each mesh's own material and
  visibility, so a rebuild wipes it and a registry re-paints it (`modeller.html` §B1-ROW1 `decor`). One material per mesh
  (35,552 on Terminal) is what makes per-mesh tinting possible.
- **Links are resolved at edit time and written as rows:** a door slid along a wall writes its own GEOM_MOVE + the hole's
  GEOM_CUT_MOVE; a moved host writes `induced:'hosted-by'` rider moves; a grid stretch writes rider commands
  (`modeller.html` ~3384, ~3467; `bonsai_itemdrag.js` ~485). The fold never recomputes a relation: good for touch sets,
  but the relation itself is not in the data, only its consequences, and each new gesture re-derives it from geometry.
- **Position is already per-feature:** the INSERT placement is immutable; MOVE/ROTATE/SCALE/ROOM_MOVE sum into a net
  per-fid delta, GRID_MOVE adds commands, CUT_MOVE shifts a void. Position = f(the feature's own rows), which is
  exactly what §3 exploits.

**A. Per-feature projection** (= §3). The base for B and C. Recommended now.

**B. Relations as data: link rows, positions derived dynamically.** A `GEOM_LINK {child, host, kind, offset}` row
(kinds: `fills-opening` door↔wall, `hosted-by`, `on-grid`) written once; the fold derives the child's position from the
host's CURRENT position + offset. Moving a wall then writes ONE row and its doors follow on screen (Revit's hosting
behaviour), instead of writing a rider row per door. The projection keeps a reverse index host → children, so the touch
set of a host edit = host + its linked children. The same shape gives the missing "type": a `GEOM_TYPE_OVERRIDE
{typeKey, param, value}` row plus instances keyed to the type, so "edit the type" is 1 row instead of K
(§AUTHOR-FEASIBILITY: 1,000 rows today at K=1,000). Costs: a dependency order (a child depends on its host's state) with
a cycle guard; old logs keep folding as they are (rider rows stay valid). Suggested first kind: `fills-opening`, which
insert-with-opening and the slide already compute.

**C. View state off the meshes.** Keep view state in a per-fid table and render it through shared materials keyed by
(base colour, state), or through BatchedMesh per-instance colour/visibility (the Viewer's perf lane already moved there:
BIMCompiler `BROWSER_SCALE_GROWTH.md` WI-1). Effects: thousands of materials become a handful; selecting is a colour
change, not a material edit; a fold no longer needs the decor re-paint. Costs: picking/raycast and per-mesh tint code
change; memory and render structure are the perf lane's (`BROWSER_SCALE_GROWTH.md` owns them), so C goes there as a
proposal, not built here.

**Recommendation:** A now; B with `fills-opening` first, after A's parity witness is green; C handed to the perf lane.
**✅ Owner ruled (B), 2026-12-11: "should be".** Relations are stored as links; positions of linked elements are derived on
screen. Spec: §5.

## §5 B — Relations as data, rides derived by the fold (owner ruled 2026-12-11: "should be"). SPEC, not built.
### §5.1 What exists today (read from bim-ootb main)
- **The relations are already data, but outside the op log.** `rel_fills_host` in the building DB (opening, host,
  filling; extracted from the IFC) is read by `cross_edges.js` (`deriveAll`, ~L347) into `window.swXEdges.fills`
  (`str_walker_outliner.js` ~L583), keyed by GUID and bridged to featureIds by `__arcFidByGuid`.
- **At each edit, a rule turns relations into rider rows:**
  | gesture | rider rows written | code |
  |---|---|---|
  | move a host (gizmo, nudge) | one `GEOM_MOVE induced:'hosted-by'` per filling (`SdgCascade.ridersFor`, one hop) | `modeller.html` commitMove |
  | orange auto-heal of a host | one `GEOM_MOVE induced:'sdg-autoheal-ride'` per filling | `modeller.html` `_healOps` |
  | slide a door/window along its wall | `GEOM_MOVE induced:'fills-opening'` for its opening element + one `GEOM_CUT_MOVE` per tied cut | `bonsai_itemdrag.js` resolveDrop |
  | grid stretch / block shift | rider featureIds inside the GRID_MOVE `commands` | `modeller.html` commitGridMove |
  | paste / copy-into-wall | copies' fills edges appended to `swXEdges.fills` **in memory only** | `modeller.html` `_publishCopies` |
- Consequences: a host edit writes 1 + k rows; the relation that caused them is not in the log; a relation the USER made
  (a pasted door in a pasted wall, a copy-into-wall) lives only in page memory. Whether a reload restores it is not
  proven by any witness today: §5.5 L5 measures it.

### §5.2 The relation index (one owner)
`Bonsai.relations`: one deterministic index built from two sources, in this order of trust:
1. **Extracted** relations: `rel_fills_host` (read-only; the IFC's own words, non-invent).
2. **Link rows** in the signed log (§5.3), applied in id order over (1); the latest active row for a child wins.
It answers `hostOf(fid)`, `childrenOf(fid)`, `kind(child)`. It is rebuilt only when a link row or the extracted set
changes, and it is the ONE place every consumer asks (the cascade, the gate's `_gateRel`, the touch sets of §3.1, the
slide). `SdgCascade.ridersFor` becomes a reader of it, not a second source.

### §5.3 New rows
- `GEOM_LINK {child, host, kind, via?}`: kind `fills-opening` first (door/window ↔ wall; `via` = the opening's cut
  id when the hole is a GEOM_CUT). Written by: copy-into-wall, paste of a hosted pair, and a re-host (a door dragged into
  a different wall, when that gesture exists). Never written for relations the extraction already states.
- `GEOM_UNLINK {child}`: ends a link (e.g. a door deleted from its wall keeps no stale link). Undo of either row
  restores the previous index state (the row is simply inactive).
- Refused at commit, logged `§LINK-REFUSE reason=…`: a link that closes a cycle (host chain revisits the child), a host
  that is not an active feature, a kind not in the data row set of kinds.

### §5.4 The derived ride (fold rule)
- A host's transform row (GEOM_MOVE / GEOM_ROOM_MOVE member / GEOM_GRID_MOVE command) committed with `ride:'derived'`
  propagates its delta to `childrenOf(host)` at fold time: same translation, as the rider rows do today (rigid, one hop,
  then down the chain in host order). A cut tied to a filling (`P.slide.fillingFid`, or a link's `via`) receives the
  filling's along-wall delta through the existing `CutMove.slideShiftM` (byte-identical to today's GEOM_CUT_MOVE rider).
- **Backward compatibility, no migration:** a host row WITHOUT `ride:'derived'` propagates nothing. Every log written
  before this change already carries its rider rows, so it folds exactly as today (no double move). New gestures write
  `ride:'derived'` and no rider rows.
- Rotation: today's rotate gesture writes no hosted-by riders; the derived ride keeps that (translation only) and logs
  `§LINK-RIDE-SKIP kind=rotate host=<fid>` when a linked host is rotated, so the gap is visible. Rotating children about
  the host's pivot is a named follow-up, not part of this step.
- Touch sets (§3.1) gain: a `ride:'derived'` host row touches host + `childrenOf(host)` (transitively), read from the
  index; a link/unlink row touches the child (and its `via` cut).
- The planner's gate (§GATE-1) is unchanged: it checks the scene after the fold, whatever produced the positions.

### §5.5 Witnesses (each names its issue; RED-first where a control exists)
- **L1 W-LINK-RIDE-PARITY** (issue: "a derived ride may land doors where rider rows did not"): Duplex, all 18 hosts of its
  36 openings, each moved by a real gizmo gesture: door/window/opening positions and the hole (ray through old/new
  centre, as W-E2E-SLIDE-REAL E5) equal main's rider-row result to ≤1e-6 m. Rows written per host move: main 1 + k (+ cuts),
  derived 1 (asserted, counted from the log).
- **L2 W-LINK-OLD-LOG** (issue: "old logs double-move"): a log recorded on main with rider rows folds to the same scene
  (per-fid position-buffer hash). RED control: a build that ignores the `ride:'derived'` gate must FAIL this.
- **L3 undo/redo:** one Ctrl+Z of a derived host move restores host + every child (≤1e-6); Ctrl+Y re-applies.
- **L4 copy-into-wall:** writes exactly one `GEOM_LINK`; moving the target wall carries the copy and its hole.
- **L5 reload:** after a reload, L4's wall still carries its copy (today's in-memory `_publishCopies` edges: measured
  first on main, reported as found; the link row must make it pass).
- **L6 cycle:** a link closing a loop is refused (`§LINK-REFUSE reason=cycle`), nothing committed.
- **L7 gate unchanged:** W-SDG-GATE / W-E2E-GESTURE-UNDO stay green.

### §5.6 Build order (after §3's parity witness is green)
1. `Bonsai.relations` index over the extracted set only + `SdgCascade.ridersFor` reading it (no behaviour change; L7 green).
2. `ride:'derived'` on host moves + the fold rule + L1/L2/L3.  3. `GEOM_LINK`/`GEOM_UNLINK` + copy-into-wall/paste + L4/L5/L6.
4. Then the same shape for types (`GEOM_TYPE_OVERRIDE`, §4 B): a separate spec section before any code.

### §3.5 RESULT 2026-12-11 — F0a + F0b BUILT (W-FOLD-GPU)
- `bonsai_kernel.js` foldChainToScene: the clear removes children from the back and frees each removed mesh (`_disposeMesh`: geometry
  always; a material only when flagged `bonsaiOwned` at build, so a borrowed shared material is left alone). Logs
  `§BONSAI §FOLD-CLEAR removed=<n> ms=<t>`. Materials made by `_buildMesh` (incl. anchors) and `author()` carry the flag; an x-ray clone
  copies it.
- **W-FOLD-GPU** (`modeller/tests/witness_fold_gpu.js`), RED on main 827332c1 then GREEN:
  | | main | this change |
  |---|---|---|
  | Duplex GPU geometries before → after 3 re-folds | 199 → 983 (G2 ❌ +784; G3 ❌ no line) | 199 → 199 (G1–G3 5/0) |
  | Terminal clear of 35,552 children | 504 ms front-first (pre-spec probe) | 41–44 ms (G4 ✅; G1/G2 INCONCLUSIVE: Terminal's group is not drawn in the open view, GPU count 3) |
- Re-run, unchanged: W-PATTERN-DECOR-REFOLD 8/0, W-E2E-INSERT-OPENING 7/0. W-E2E-SEL-TINT-REFOLD 7/2 on this change AND on main 3a2e284f
  (T3/T4: the scrub leaves the same mesh uuid, so "rebuilt mesh" is not observed) — pre-existing, not caused here; left for its owner.
- Found: one `_foldUpto()` on Duplex can be followed by a second fold started by a page listener (4 clears for 3 calls), so G3 asserts
  "every clear frees the whole group", not an exact count. Terminal twice seeded nothing within 5 min while the OCI geo download
  (55 MB, ~30 s) was slow; the witness prints INCONCLUSIVE with the last §-lines in that case.

### §3 RESULT 2026-12-11 — F-INCR host path BUILT (W-FOLD-INCR-PARITY / -COST)
- `bonsai_kernel.js`: `_foldIncremental` (diff of active rows vs the remembered projection → touch sets §3.1 for host-path ops →
  re-derive only those inserts via the SAME `foldInsert` + `_netMaps`, which the full path now shares) · `_projRemember` after every full
  fold · `_touchHost` · `?fold=full` / `window.__foldFull` force the full replay (the parity oracle). Falls back to the full replay, logged
  `§FOLD-INCR-FALLBACK reason=…`, when: a changed row is not a host-path op (cuts, leaf solids, cut-moves, arrays…: §3.7 step 4), a touched
  feature is worker-promoted, the promoted set changed, the scene was changed outside the fold (optimistic leaf append), or the change is
  large (> max(256, ¼ of the log): a new building). `clearKernelCache` forgets the projection.
- **W-FOLD-INCR-PARITY** (`modeller/tests/witness_fold_incr_parity.js`), 10 real steps (move, rotate, scale, 2-element gesture, room move,
  undo, redo, scrub back 3, scrub forward, delete), each compared per fid (vertex count, position hash, AABB, visible, colour) with a full
  replay of the same cursor:
  | building | result | fold per step |
  |---|---|---|
  | SampleCastle (3,295 ops) | 22/0, 10 of 10 incremental | 1–10 ms (main: 142–188 ms) |
  | Duplex (232) | 21/0, 9 incremental + step 1 INCONCLUSIVE (fallback `promotion-changed`, first fold after open) | 0–4 ms |
  | Terminal (35,552) | 23/0, 10 of 10 incremental, **C1 one move: fold 14 ms (main 2.4–4.1 s)** | 7–17 ms |
  | **RED control** (SampleCastle, GEOM_ROTATE dropped from the touch set) | **P2 FAILS** (1 of 3,290 fids differs) — the witness can see a wrong touch set | — |
- What is left of a Terminal edit (commit wall ~1.8–2.0 s) is the whole-chain verify: §2 V-INCR (in build) removes it.
- Re-run: W-FOLD-GPU 5/0 (now forces `__foldFull`: an unchanged re-fold no longer clears), W-PATTERN-DECOR-REFOLD 8/0, W-E2E-INSERT-OPENING
  7/0, W-E2E-SLIDE-REAL (Duplex) 8/0 (+E7 INCONCLUSIVE, as before). W-E2E-SEL-TINT-REFOLD 7/2 exactly as on main: its T3/T4 also read
  "same uuid" on main, i.e. its slider drive produced no re-fold there — its tint claim judges nothing; left for its owner, not greened here.
- Not covered by the witness (said): GEOM_GRID_MOVE (needs a real grid gesture; its touch set is in §3.1).

### §3.7 step 4 RESULT 2026-12-11 — worker path + F0c BUILT; F0d measured, not needed; a GTrsf kernel defect found and fixed
- **F0c-a seed cache** (`bonsai_kernel_worker.js`, `§SEED-CACHE`): box and layered seeds are cached by CONTENT (box: fid + corners; layers:
  fid + range count + a two-mix hash of the positions / indices / ranges actually sent). Read before building: on main every fold built every
  seed again and never released it (seeds were not in `shapeCache`; a cached cut replaced them in the solids map) — a per-fold occt leak.
  The cache now owns them (`seedCache`, released only by `clearCache`). Worker stats gain `seedBuilt` / `seedHits` (host `regen[…]` line).
- **F0c-b cut-move key per feature** (`§CUT-MOVE-KEY`, `_cutMoveSuffixes`): the suffix is computed per cut PARENT with `CutMove.netOverrides`
  over that parent's own cuts (the one definition, same signature format); only keys that WRITE that feature carry it: CUT / FILLET / SHELL /
  OFFSET / FILLET_VARIABLE / CHAMFER_DIST_ANGLE / DRAFT / MOVE / ROTATE by `op.parent`, GRID_MOVE per command, ROOM_MOVE per member, ARRAY
  by its template, and each `arr:<id>:<i>` clone inherits the template's suffix. A leaf (built from its own row) has none. No cut-move in play
  → keys byte-identical to before.
- **Worker-path incremental** (`bonsai_kernel.js` `_foldIncremental`, `§FOLD-INCR-WORKER`): a changed row of a worker type (cut, cut-move /
  resize, fillet family, array, leaf solids), a touched promoted insert / leaf, or a promotion flip runs the worker fold (cached) and then
  replaces ONLY worker meshes whose shape key (`hash`, now returned per mesh) changed; touched host inserts (incl. flips both ways) are
  re-folded host-side; every other mesh object is kept. Meshes carry `userData.foldMade = 'host'|'worker'`; children without it (the
  optimistic leaf append) are cleared exactly as the full replay clears them, so leaf + cut no longer falls back. The worker await happens
  before any scene change; if another fold applied meanwhile → `§FOLD-INCR-FALLBACK reason=another-fold-applied-during-worker-fold` (full).
  Line: `§FOLD-INCR … worker=1 wNew= wKept= wGone= [flips=] [outsideFold=] regen[…]`.
- **Found while building — `§GTRSF-COPY`, a kernel defect on main.** W-E2E-CUT-MOVE M5 (grid stretch of a cut wall with the hole held) went
  RED on this change: the hole read x∈[0,5] (the whole wall). Reproduced in node with the vendored occt
  (`gtrsf_copy_node_repro.{mjs,log}`): `generalTransform` is Copy=false, so a non-uniform GTrsf of a shape whose faces already carry a
  triangulation — any cached shape tessellated in an earlier fold, or sharing faces with one (a cut shares its parent's untouched faces) —
  tessellates to the STALE pre-scale triangulation (main-like case "cached cut, tessellated, then scaled": hole [0,5] instead of [1.5,3.5];
  even a plain tessellated box gets 8 stray vertices). On main it was masked whenever a cut-move re-keyed (rebuilt) the whole fold; a grid
  SCALE of a previously-tessellated worker solid without one was already exposed. Fix: `kernel.copy` (BRepBuilderAPI_Copy, fresh geometry, no
  triangulation) before the GTrsf; the copy is kept alive (the result aliases it) and released with the cache. M5 back to 12/0.
- **W-FOLD-INCR-PARITY** extended (steps 11–18): cut a wall (promotion flip), undo it, redo it, slide a door + its hole (GEOM_MOVE door +
  GEOM_CUT_MOVE in one commitGesture, the rows `resolveDrop` writes), undo, redo, leaf extrude + cut in one step, undo that cut. The oracle
  is now COLD for every step (`clearKernelCache()` before the full replay). New claim K: the slide re-cuts only its host.
  | building | result | worker steps |
  |---|---|---|
  | Duplex (232) | **39/0** (3 runs: before the GTrsf fix, after it, after merging main), all 18 steps incremental | K: slide rebuilt=2 (its host's 2 cuts) of 36, seedBuilt=0 |
  | SampleCastle (3,295) | **39/0**, 18 of 18 incremental | slide fold 95 ms, K rebuilt=5 (all 5 cuts are on that host) |
  | Terminal (35,552) | **33/0**, 15 of 15 incremental; slide + K INCONCLUSIVE (no cut tied to a filling). One run read INCONCLUSIVE ("the open seeded no op-log", the slow geo download §3.5 RESULT names); re-run 33/0 | cut a wall 126–139 ms, leaf+cut 41–521 ms; C1 move 17–21 ms |
  | **RED control** `CMKEY_RED=1` (Duplex: the worker ignores host 112's suffix) | **36/3: P14 slide, P15 undo, P16 redo FAIL** (1 of 195 fids: the host) — the cold oracle sees a wrong cache key | — |
- **Cost** (probe = BIMCompiler `scripts/modeller_probe/author_feasibility_probe.js` + `§AF-REFOLD-FULL-WARM` / `§AF-SLIDE` lines; Duplex):
  | | main 34f2327c | this change (2 probe runs) |
  |---|---|---|
  | full warm re-fold (`__foldFull`) | 1,056 / 1,449 ms (workerRT 1,048 / 1,443) | **16–24 ms** (workerRT 2–4; seedHits=18) |
  | door slide (commit wall / fold) | 4,821 / 4,783 ms, worker rebuilt=36 tess=18 | **319 / 268 ms and 1,384 / 1,352 ms**, rebuilt=2 tess=1, incremental |
  | slide undo | 1,106 ms (fallback `op=GEOM_CUT_MOVE`) | **14–16 ms** |
  | `§AF-CUT-NEW-WALL` (leaf + cut) | 795 ms | **51–59 ms** |
  | `§AF-UNDO3` | 3,199 ms | **55–62 ms** |
  | `§AF-EDIT` GEOM_MOVE (host path, unchanged) | 25 ms | 26–31 ms |
  What is left of a slide is the occt boolean of the slid host's own 2 cuts on its sewn layered seed (rebuilt=2 every run); its time varies
  0.27–1.35 s between runs on swiftshader (the parity witness's slide/undo/redo folds read 267 / 175 / 1,149 ms). Not reduced further here.
- **F0d not built:** after F0c the worker round trip of a warm full fold is 2–4 ms for all 19 Duplex worker meshes — cloning/transfer is not a
  real share. The host already keeps a worker mesh whose hash is unchanged (`wKept`).
- Re-run (before → after the GTrsf fix where both ran): W-FOLD-GPU 5/0, W-E2E-INSERT-OPENING 7/0, W-E2E-SLIDE-REAL SampleHouse 9/0 and
  Duplex 8/0 (+E7 INCONCLUSIVE as before), W-SLIDE-REAL-WALL 9/0/1 INCONCLUSIVE (W9, as before), W-E2E-CUT 6/0 (one run 1/1: C1 SELECT's click found no element, before any fold; re-run 6/0), W-E2E-FILLET 8/0,
  W-CUT-MOVE (node) 26/0, W-E2E-CUT-MOVE 12/0 (main 12/0; 11/1 on this change before §GTRSF-COPY), W-E2E-GRIDSTRETCH 7/0, -MULTI 21/0, W-E2E-DM-GRIDUNDO 8/0, W-E2E-GRIDMOVE-REAL 8/0,
  W-E2E-STRETCH-RIDE 11/0 (one run 1/1: E1 DISCOVER read null before any edit; re-run 11/0; main 11/0), W-VERIFY-INCR (Terminal) 17/0,
  W-LINKS-INDEX 8/0 (after merging main #3945). **W-E2E-SEL-TINT-REFOLD 9/0** (was 7/2 on main: undo/redo of the cut now replaces
  only the cut wall's mesh, so T3/T4 see a genuinely rebuilt mesh and judge it). W-PATTERN-DECOR-REFOLD went 6/2: its scrub's last row is a
  GEOM_CUT, now incremental, so T/C keep their mesh objects and H1/D1 ("the NEW mesh is still hidden/dimmed") judged nothing; the witness
  now forces the full replay for its re-fold (as W-FOLD-GPU does) → 8/0. `bonsai_regen_live.js` not runnable (serves `/tmp/wt-bonsai/viewer`,
  a path that no longer exists) — its claims are covered by K + the warm-fold regen line.
- Still falls back (logged): a row type in neither table (§3.1 / the worker set), a change > max(256, ¼ log), a fold-made mesh removed from
  the group outside the fold, another fold applied during the worker await. Not covered by a parity step: GEOM_GRID_MOVE / ARRAY on worker
  solids (in the worker set; grid stretch of worker solids is exercised by the grid witnesses above, not compared to a cold replay).
- Logs: `~/.cache/author_feas/fworker/` — `before_Duplex.log` (main), `after_Duplex.log` + `after2_Duplex.log`, `parity_*.log` (first
  pass) and `m_parity_*.log` (after the GTrsf fix + merge of main), `m_parity_Duplex_CMKEY_RED.log`, `gtrsf_copy_node_repro.*`,
  `e2e_cut_move.log` (RED) / `e2e_cut_move_MAIN.log` / `m_e2e_cut_move.log`, one log per re-run witness.

### §5.6 step 1 RESULT 2026-12-11 — `Bonsai.relations` index BUILT (extracted set only; no behaviour change) (W-LINKS-INDEX)
- `sdg_cascade.js` `relationIndex(fills, fidByGuid, guidByFid)`: the ONE index over the extracted `rel_fills_host` rows (as read into
  `window.swXEdges.fills`) through the §ARC-1 bridge, memoised per (fills array, its length, bridge objects): `byHostGuid`, `pairs`,
  `hostOf` (last resolved row wins, as `_gateRel` always did), `kindOf` (`fills-opening`), `childrenOf(fid)`. `ridersFor` is now a reader
  of it (same signature, same output; every caller that injects it — clipboard, bay_add, roommove, dagevu_engine — reads the index too).
- `modeller.html`: `window.Bonsai.relations` = `{index, hostOf, childrenOf, kind, ridersFor}` over the live `swXEdges`/bridge;
  `commitMove` and `_healOps` ask `Bonsai.relations.ridersFor`; `_gateRel` takes its hosted-by pairs from `index().pairs` (anchors still
  excluded there). `stretchRide` (grid) and the slide still read the rows themselves — not consumers of a host→children ride, left as is.
- **W-LINKS-INDEX** (`modeller/tests/witness_links_index.js`, real Open of Duplex, oracle = main f09e0ea9's `ridersFor` and `_gateRel`
  loops copied verbatim): GREEN 8/0 — 50 fills rows, 36 resolve to (host, filling) fids, 29 host fids, 38 filling fids; X1 every host's
  `childrenOf`/`ridersFor` == the scan (0 of 29 differ), X2 one `ridersFor` over all hosts == scan (36 riders), X3 `hostOf` 0 of 38 differ,
  X4 `__gateRel()` hostOf (36) + `related` == `_gateRel`'s old loop, X5 one object on re-read, rebuilt when the fills array is replaced.
  **RED control** (`LINKS_INDEX_RED=1`, one child removed from the live index): X1 + X2 FAIL (host 112 → [73] vs the scan's [73,42]), 6/2.
- Unchanged (L7): W-SDG-CASCADE-MODELLER 7/0, W-SDG-GATE 18/0 (both before and after), W-E2E-GESTURE-UNDO 6/0 (real gizmo drag on a
  hosting wall: 1+2 rows, one Ctrl+Z / Ctrl+Y / Ctrl+Z, Save not blocked). `witness_sdg_cascade_smoke.js` / `witness_sdg_gate_smoke.js`
  could not run here: they `require('playwright')`, which is installed in no node_modules on this machine (pre-existing, not touched).
- Measured on main for §5.6 step 2 (W-LINK-RIDE recording run, Duplex): **18 hosts carry the 36 fillings; one nudge per host writes
  54 rows in all (1+k per host: 2…6)**. Logs: `~/.cache/author_feas/links/s1_*.log`, `s2_MAIN_record.log`.

### §5.6 step 2 RESULT 2026-12-12 — derived ride BUILT: a host move writes ONE row, its fillings ride on screen (W-LINK-RIDE L1/L2/L3)
- **Commit side** (`modeller.html`): `Bonsai.relations.rideClosure(fid)` (SdgCascade.rideClosure over the index: children, then theirs,
  breadth-first, each once, a cycle stops) and `planRides(hosts, claimed, mk, riderOp)`. `commitMove` and `_healOps` give a host ONE
  `GEOM_MOVE {…, ride:'derived'}` when every one of its riders is free (not selected / healed, not already riding another host of the same
  gesture); any other host keeps today's shape (own row + one `induced` rider row per free filling), so a co-selected door is never moved
  twice. Logs `§LINK-RIDE derived host=… children=[…]`. `commitRotate` logs `§LINK-RIDE-SKIP kind=rotate host=… children=n` (translation
  only, §5.4). The slide, grid stretch, room move, bay add and paste keep their rows (not host moves in the §5.6-2 scope).
- **Fold side** (`bonsai_kernel.js`): `_rideExpand(ops)` = the ONE expansion: after each row whose `ride` is `derived`, one virtual
  `GEOM_MOVE {parent: rider, induced:'derived-ride'}` per rider (the exact row main wrote), carrying the host row's id/op_hash. `_netMaps`
  sums it (host-side inserts) and `_kernelOps` sends it to the worker (a rider that is a worker solid; its cache key = op_hash + rider id).
  A row without the flag rides nothing, so an old log folds as before. `_touchHost` of a derived row = host + its riders; the projection
  remembers the relation index and a changed index with derived rows active → `§FOLD-INCR-FALLBACK reason=relations-changed`.
  Logs `§LINK-RIDE fold derivedRows=n rides=m`, `§LINK-RIDE-NOINDEX` when a derived row meets a page with no relation index.
- **W-LINK-RIDE** (`modeller/tests/witness_link_ride.js`, Duplex, every host that carries fillings nudged by the Move tool's arrow key =
  commitMove, the gizmo's keyboard twin; baseline RECORDED ON MAIN f09e0ea9 with the same witness):
  | | main (record run) | this change |
  |---|---|---|
  | rows per host move (18 hosts, 36 fillings) | 1+k: 2…6, **54 in all** (`L1-rows` asserts 1 → would FAIL) | **1 each, 18 in all** (`ride=derived`) |
  | L1 parity: elements moved + their boxes vs main (≤1e-6 m) | — | **0 of 18 host moves differ**; after all 18 kept: 0 of 196 fids differ |
  | L2 main's log (36 rider rows) imported here | — | **0 of 196 fids differ** |
  | L2 **RED control** (`LINK_RIDE_RED=1` → `__rideGateIgnore`: every host row rides, flag or not) | — | **FAIL: 36 of 196 fids differ** (every filling moved twice) |
  | L3 one Ctrl+Z restores every element / Ctrl+Y re-applies / Ctrl+Z again | 18 of 18 / ✓ | 18 of 18 / ✓ |
  GREEN 8/0 (`s2_link_ride.log`), RED 7/1 (`s2_link_ride_RED.log`), main record 5/0 (`s2_MAIN_record.log`).
- **W-FOLD-INCR-PARITY** gained 4 link steps (derived host move, id-targeted undo, redo, and the old rider-row shape of the same move;
  `O.redo()` re-applies the lowest-id undone row, which by then is an earlier step's, so the redo is `setUndone([id], false)`): Duplex
  **47/0**, the derived move incremental (`touched=6 rebuilt=5` for host 104 + 5 riders, 82–93 ms); SampleCastle **47/0** (host 735 + 5).
  **RED control 3** (`LINK_TOUCH_RED=1`, riders dropped from the derived row's touch set): **P19 + P20 FAIL** (5 of 196 fids differ), 45/2.
- Unchanged / re-run: W-E2E-GESTURE-UNDO 6/0 — its G1 now accepts the derived shape (a REAL gizmo drag on wall 110 lands **1 row**
  `ride=derived`, wall + 2 riders moved by the same delta, res 9e-8; one Ctrl+Z/Ctrl+Y/Ctrl+Z exact; Save not blocked). W-LINKS-INDEX 8/0,
  W-E2E-INSERT-OPENING 7/0, W-SDG-CASCADE-MODELLER 7/0, W-SDG-GATE 18/0, W-CLIPBOARD 6/0.
- **Said, not hidden:** (a) deleting a HOST soft-deletes its own rows, now including its derived moves, so its fillings go back to where
  they were before those moves (main: the fillings' own rider rows survive and they stay moved). Neither is "delete the hosted door with
  its wall"; no witness covers it. (b) A pasted copy of a derived-moved host carries the `ride:'derived'` row; the copy's filling rides it
  through the in-memory pasted edges (`_publishCopies`) until step 3's link rows make that data.
- Logs: `~/.cache/author_feas/links/s2_*.log`, baseline `main_link_ride.json`.

### §5.6 step 3 RESULT 2026-12-12 — GEOM_LINK / GEOM_UNLINK BUILT; copy-into-wall and paste write the link (W-LINK-ROWS L4/L5/L6)
- **Rows.** `GEOM_LINK {parent: child, child, host, kind, via?}` / `GEOM_UNLINK {parent: child, child}` (`parent` = the child, so
  `deleteFeature` of the child also ends its link). `SdgCascade`: `LINK_KINDS = ['fills-opening']`, `linkRow`, `linksFrom(ops)` (latest
  row per child wins), `withLinks(ext, links)` (same reader API; a child named by a link row takes its host from that row only; works with
  no extracted index), `linkRefusal` (kind, self, host not active, cycle: the host's own host chain reaches the child, or the host rides
  the child). `Bonsai.relations`: `ext()` (extracted) / `index()` (ext + the active log's link rows, memoised per op array + cursor),
  `ridersFor` and `rideClosure` read `index()`, `linkOp`, `link`, `unlink` (refusals log `§LINK-REFUSE reason=…`, nothing committed).
- **Fold.** `_rideExpand` applies link rows IN OP ORDER over `ext()`: a derived row moves the riders the relations had at ITS place in
  the log (a door linked later does not take the wall's earlier moves; an unlink ends rides after it only). Link rows never reach the
  worker (`_kernelOps`). `_touchHost(GEOM_LINK|UNLINK)` = child + what rides it; a derived row's touch set now reads `index()`.
- **Writers.** Copy-into-wall commits `GEOM_INSERT + GEOM_CUT + GEOM_LINK {child: copy, host: target, via: the cut}` as ONE gesture
  (`§INSOPEN commit … link=#id`). Paste (`Clipboard.build(…, {links:true})`) writes one `GEOM_LINK` per copied (host, filling) pair
  (pairs from `index()`, so linked fillings count) placed right after the later of the pair's two inserts, before any copied move — so a
  copied `ride:'derived'` host move carries the copy. A source's own link rows are never copied as edits (they would have refused the
  copy: not in `PER_PARENT`). `modeller_history.js`: GEOM_LINK/UNLINK are history nodes (one Ctrl+Z; found: without it the unlink was
  `§HIST_DROP … not-significant` and Ctrl+Z undid the PREVIOUS node, the whole copy-into-wall).
- **W-LINK-ROWS** (`modeller/tests/witness_link_rows.js`, Duplex, real `#b-insopen` mode + its click hook, real Move-tool nudges, real
  page reload + re-Open). RED-first on main (4fb1dd43 / f09e0ea9, same witness):
  | claim | main | this change |
  |---|---|---|
  | L4 copy-into-wall writes one GEOM_LINK | ❌ 2 rows, no link | ✅ 3 rows, `{child:233, host:1, via:234}` |
  | L4 moving the target wall carries the copy (≤1e-6 m) + its hole | ❌ **copy left behind** (dc=0, wall dx=1; the hole moves) | ✅ err 1.2e-7, hole open at the moved centre |
  | L4u unlink → wall moves alone; Ctrl+Z of the unlink → rides again | INCONCLUSIVE (no API) | ✅ |
  | L4p paste of wall 37 + door 38 writes one GEOM_LINK | ❌ none (edges in page memory) | ✅ one |
  | L4p pasted wall carries pasted door before reload | ✅ (memory edges) | ✅ |
  | **L5** after page reload + re-Open: the relation index still names the copy's / pasted door's host | ❌ / ❌ (no row; bridge + edges gone) | ✅ / ✅ (2 link rows, read with NO building edges) |
  | L5 on-screen ride after reload | INCONCLUSIVE | INCONCLUSIVE — see below |
  | L6 link a host under its own door → refused, 0 rows | INCONCLUSIVE (no API) | ✅ `§LINK-REFUSE reason=cycle` |
  Tally: main 2/7 (`s3_MAIN_link_rows2.log`); this change 9/2 (`s3_link_rows2.log`), the 2 FAILs = the reload defect below.
- **Found, pre-existing, blocks L5's on-screen half (MEASURED on main, 3 ways):** after a page reload, a Duplex log does not fold AT ALL
  — `GEOM_CUT parent 112 not found`, 0 meshes. Same with no edit at all (`probe_reload_none.log`), after a copy-into-wall
  (`probe_reload_insopen.log`), and when the exported native .db is imported into the fresh page (`probe_reload2.log`); without a re-Open
  nothing is restored (`probe_reload_noreopen.log`). The restored log's seeded opening cuts need promoted wall seeds that the restore-time
  fold does not have. Not caused here, not fixed here (outside §5). **→ fixed in §6 (L5 on screen now GREEN).**
- **Parity:** W-FOLD-INCR-PARITY + 4 link-row steps (link a host-path pick under host 104, derived move of 104 = 7 features, unlink,
  unlink undone): Duplex **55/0**, all incremental (`s3_parity_duplex.log`). Re-run green: W-LINK-RIDE 8/0 (L1/L2/L3 vs main's record),
  W-E2E-INSERT-OPENING 7/0 (E2 now asserts 3 rows incl. the link), W-E2E-GESTURE-UNDO 6/0, W-LINKS-INDEX 8/0, W-CLIPBOARD 6/0 (node).
  W-CLIPBOARD-KEYS: K1 `no empty ground point in view` FAILS identically on main 4fb1dd43 (`main_clipboard_keys.log`) and here — pre-existing.

## §6 RELOAD-FOLD — defect, cause, fix (2026-12-12; reported by the §5.6 step 3 builder, not yet confirmed by anyone else)
### §6.1 Issue
After a page RELOAD, a Duplex op-log does not fold at all: `GEOM_CUT parent 112 not found`, 0 meshes. Reported three ways (§5.6 step 3
RESULT, logs `~/.cache/author_feas/links/probe_reload*.log`): reload + re-Open with no edit, reload + re-Open after a copy-into-wall,
and an exported Native .db imported into a fresh page. Without a re-Open the boot instance is the scratch key (`restore active=0`) —
that is the boot contract, not this defect. W-LINK-ROWS L5's on-screen half is INCONCLUSIVE because of it.
**Suspected (to be measured, §6.2):** a LOAD fold (`setModelKey` / `reload` / `importBytes` / `restore` → `_foldUpto` →
`foldChainToScene`) runs before `Bonsai.library.registerRealGeometry` has the building's meshes, so `_computeSeeds` cannot seed the
layered / uncut walls the 36 `slide_openings` cuts need (`_insertCutLayerSeed` reads `layersFor` / `isUncutBody` of a REGISTERED
mesh), the worker throws on the first cut, and the rejection aborts whatever called the load.
### §6.2 Measured cause and the fix
**Measured** (W-RELOAD-FOLD on main `160b9ac4`, 0/5, `RED_main_160b9ac4.log`; the same R1 FAIL on `8ba2d4ca`, `base_8ba2d4ca.log`):
the Open path is `_forkEditable` → `oplog.setModelKey('mo_<key>')` **.then** (fetch the geo db → register the walk meshes →
`_seedArcEditable` → `registerGeometry` + the idempotent `commitSeedGroup` → its fold). `setModelKey` folds the saved log at once —
before the geo db is fetched, so no real mesh is registered: every insert is `§LOD400-REFUSE`d host-side, and the 18 cut parents
(layered / `slide_hosts` uncut walls) cannot be seeded (`_insertCutLayerSeed` needs `layersFor` / `isUncutBody` of a REGISTERED mesh),
so the worker throws `GEOM_CUT parent 112 not found`. The throw REJECTS `setModelKey`, so the `.then` never runs: no geo fetch, no
seed, no second fold — nothing is ever drawn (R1 196→0 fids, R2 197→0). An import into a fresh page has the same throw and, besides,
no source of the meshes at all: a resident's Native .db carries no `geom_assets` (§L35 stores them only for DXF / LOD builds).
A worker failure does not wipe meshes (the throw comes before the clear); it leaves the previous scene and rejects the caller.
**A second, quieter defect behind the same symptom (measured while bisecting, R1 on Clinic, no cut rows):** the `setModelKey` fold
refuses every insert (no mesh yet) and succeeds with 0 meshes; §FOLD-INCR remembers that projection; the seed's re-fold after the geo
arrives changes no row, so the incremental fold keeps the empty scene — reload + re-Open draws 0 of 1,950, no error at all.
**Fix (generic, no building names):**
1. **A load fold never aborts its caller.** `restore` / `reload` / `importBytes` / `setModelKey` fold through `_loadFold(upto, why)`:
   it states what the log names but the page does not have (`§RELOAD-FOLD why=… ops=… named=<distinct realGeomHash> missing=<n>
   fids=<n>`), folds with `{load:true}`, and a fold failure is a named line (`§RELOAD-FOLD fold-fail …`), never a rejection.
2. **Kernel, load fold:** a worker failure (`{load:true}` only) is logged `§RELOAD-FOLD worker-fail reason=… kernelOps=n`; the host
   path is still built (what can be drawn is drawn; a missing real mesh stays refused, never a box) and no projection is remembered,
   so the next fold is full. A commit fold still throws (its caller refuses the edit) — unchanged.
3. **Kernel, both folds:** the projection remembers the inserts refused for a missing real mesh (fid → realGeomHash); the next
   incremental fold, finding one of those meshes now registered, takes the full replay (`§FOLD-INCR-FALLBACK reason=geometry-arrived
   n=…`) — else the seed's fold after a load fold short of geometry would keep the empty scene (nothing changed in the log).
4. **Native .db carries the meshes it names (§L35 completed for residents):** `Bonsai.exportDb` writes, into a COPY of the exported
   bytes, a `geom_assets` row for every registered real mesh a GEOM_INSERT names (same table, same reader `_registerStoredGeometry`,
   layers and the uncut flag included), so the file folds in a page that never opened the building. The live op-log and its autosave
   are not grown (measured: the Duplex file goes 180 KB → 2.7 MB with its 138 meshes — kept out of every autosave); Save's
   catalog snapshot passes `assets:false` and is unchanged. Logged `§GEOM-ASSETS stored meshes=n bytes=b`.
5. An import that still misses meshes (an older file) toasts what is missing once; nothing is drawn in their place.
### §6.3 Witness — W-RELOAD-FOLD (`modeller/tests/witness_reload_fold.js`; issue: "a reloaded Duplex log draws nothing")
Per-fid snapshot = vertex count + FNV-1a of the position bytes + visible (the `witness_fold_incr_parity.js` snapshot), taken after the
scene mesh count has settled (stable for 4 s; never by polling `oplog.length`, a known flake).
- **R1 RELOAD** open Duplex → snapshot S0 → page reload → re-Open Duplex → snapshot: same fid set, 0 fids differ, no page error.
- **R2 RELOAD AFTER COPY-INTO-WALL** a real copy-into-wall (`#b-insopen` + its click hook) → snapshot S2 → reload → re-Open → same fid
  set and hashes as S2. **R2-L5** then a Move-tool nudge of the target wall carries the copy by the wall's delta (≤1e-6 m): the
  on-screen half of W-LINK-ROWS L5.
- **R3 IMPORT** Export ▸ Native .db of that state → a FRESH page (new browser context: empty storage, no building open) → the real
  `#b-open ▸ Open local .db…` file chooser → same fid set and hashes as S2.
- **R4 HONEST WAIT** the same log WITHOUT the meshes it names (no `geom_assets`, i.e. a .db exported before this fix) imported into a
  fresh page: no page error, a named `§RELOAD-FOLD` line says which meshes are missing, and nothing is drawn in their place
  (`§LOD400-REFUSE` kept: 0 meshes whose fid names an unregistered realGeomHash). Never a box.
A claim that judged nothing (0 fids in S0, no copy-into-wall plan, export failed) prints INCONCLUSIVE, never PASS. RED on main first.

### §6 RESULT 2026-12-12 — RELOAD-FOLD fixed: a reloaded / imported log draws the scene it drew (W-RELOAD-FOLD 6/0)
- **Bisect (W-RELOAD-FOLD R1, real reload + re-Open):** the Duplex defect is **pre-existing, not today's**: R1 green on `e88a924b`
  (parent of #3926), RED on `c5145c0a` (**#3926**, §SLIDE-REAL-WALLS Phase B: its `arcseed-cuts-<key>` GEOM_CUT rows are the first cuts in
  a seeded log), RED on `8ba2d4ca` (the day's start) and on main `160b9ac4`. Bisecting the same claim on a building with NO cut rows
  (Clinic) found a second defect behind the same symptom that **was introduced today by #3943** (§FOLD-INCR host path): green on
  `8ba2d4ca` and `28994508` (#3940), RED on `34f2327c` (#3943) and on main — 1,950 → 0 meshes, no error at all.
- **Cause, from the log.** main Duplex R1: `§RELOAD-W R1 fids 196→0 … errs=1 Error: GEOM_CUT parent 112 not found | §TOAST kind=error
  GEOM_CUT parent 112 not found` — the `setModelKey` fold ran with 0 registered meshes, the worker threw, `setModelKey` rejected and
  the Open chain's `.then` (geo fetch → seed → re-fold) never ran. main Clinic R1: `open chain after reload: model=1 §STRWALK-MO=1
  §ARC-SEED-WIRE=1 commitSeedGroup=1`, `fids 1950→0 … errs=0` — the chain ran, but the seed's re-fold was incremental over a log that
  had not changed and kept the empty (all-refused) scene. Native .db into a fresh page: `export bytes=180224 geom_assets=0`, then the
  same throw. A worker failure never wiped host meshes (it threw before the clear); it rejected the caller.
- **Fix (§6.2 items 1–5):** `bonsai_oplog.js` `_loadFold` (restore / reload / importBytes / setModelKey) logs
  `§RELOAD-FOLD why=… named= missing= fids=` and never rejects; `bonsai_kernel.js`: a load fold's worker failure is
  `§RELOAD-FOLD worker-fail reason=…`, the host path is still built, no projection kept; every fold remembers inserts refused for a
  missing mesh and the incremental fold takes the full replay once one registers (`§FOLD-INCR-FALLBACK reason=geometry-arrived`);
  `Bonsai.exportDb` writes `geom_assets` for the named registered meshes into a copy of the exported bytes (`bonsai_library.js`
  `realGeometryEntry`, `bonsai_oplog.js` `withNamedGeometry`); Save's catalog snapshot passes `assets:false`. `§LOD400-REFUSE`
  untouched: R4 shows 0 meshes drawn for 197 fids whose mesh is missing.
- **W-RELOAD-FOLD** (`modeller/tests/witness_reload_fold.js`):
  | | main `160b9ac4` | `8ba2d4ca` | this change |
  |---|---|---|---|
  | R1 reload + re-Open, no edit (Duplex) | ❌ 196→0 | ❌ 196→0 | ✅ 196→196, 0 differ |
  | R1 on Clinic (no cuts) | ❌ 1,950→0, no error | ✅ | ✅ 1,950→1,950, 0 differ |
  | R2 copy-into-wall, reload | ❌ 197→0 | ❌ 197→0 | ✅ 197→197, 0 differ |
  | R2-L5 the target wall carries the copy after reload | INCONCLUSIVE (nothing drawn) | INCONCLUSIVE | ✅ err 1.2e-7 m |
  | R3 Native .db → fresh page (new context, real file chooser) | ❌ 197→0 + page error | ❌ | ✅ 197→197, 0 differ (`geom_assets=138`) |
  | R4 same file without geom_assets | ❌ page error, no named line | ❌ | ✅ no error, `§RELOAD-FOLD … missing=138 fids=197`, 0 drawn |
  | tally | **0/5** | **0/5** | **6/0** |
  Found while writing it: an Open seeds the walls and THEN commits their opening cuts, and that second fold swaps 18 host meshes for worker
  meshes at the same mesh count — a settle on the count alone snapshotted the in-between scene (`fix1_R1_diag.log`: 18 fids 40 verts
  host → 324–372 verts worker). The witness settles on count AND a digest of every mesh's position bytes, after `__arcSeedReady`.
- **W-LINK-ROWS L5 on screen: judged and GREEN** — 13/0 (was 9/2 with L5 RIDE INCONCLUSIVE): after reload + re-Open, nudging the target
  wall carries the copy (dc=[1,0,0], err 0) and the pasted wall carries its pasted door (err 0); 199 meshes drawn.
- **Re-run on this change:** W-FOLD-INCR-PARITY Duplex 55/0 and SampleCastle 55/0 (0 INCONCLUSIVE), W-VERIFY-INCR (Terminal) 17/0,
  W-LINK-RIDE 8/0 (vs main's record), W-E2E-INSERT-OPENING 7/0, W-E2E-SLIDE-REAL (Duplex) 8/0, W-E2E-OPLOG-LOAD-NO-AUTOSAVE 11/0,
  W-E2E-OPLOG-CLEAR-IDB 10/0, W-E2E-ANCHOR-SAVE-ROUNDTRIP 6/0, W-FOLD-GPU 5/0. **Same on main `160b9ac4` (pre-existing, not caused here):**
  W-E2E-TERMINAL-OPEN 2/5 on both (the status line never leaves "ready", 0 ops in 90 s — the Open did not start in this headless run),
  W-E2E-EXPORT-DB 4/2 on both (E1: the menu now has 8 rows, the witness expects 3; E4: its `importLog` is read before the import line —
  every other E4 term holds here, incl. a BYTE-IDENTICAL re-export of the 2.7 MB file).
- Cost: the Duplex Native .db is 180 KB → 2.7 MB (138 meshes). Terminal's export size with meshes: not measured.
- Logs: `~/.cache/author_feas/reload/` — `RED_main_160b9ac4.log`, `base_8ba2d4ca.log`, `bisect_*.log`, `RED_main_Clinic_R1.log`,
  `fix1_*.log` / `fix2_Duplex.log` / `fix_Clinic_R1.log` / `final_*.log`, `reg_*.log` (re-runs), `main_export_db.log`, `main_terminal_open.log`.

### §6.4 SPEC 2026-12-12 — a load fold that could not rebuild the model says so ON SCREEN (nightly regression, written before code)
**Issue (first nightly regression run, 2026-12-12 01:29, `witness_dxf_reload_double` claim O, DXF2BIM_MODELLER_LANE §L35):** §L35 rules
that a saved model the page cannot rebuild is stated on screen ("Your saved model could not be rebuilt: <reason>. Ctrl+Z removes its last
step."). The boot restore wrote that line from the `catch` of `oplog.restore()`. §6.2 item 1 made every load fold resolve (never reject),
so the `catch` never runs: a model converted before §L35 (no `geom_assets`; the private shed set) now reloads with the worker failing (`GEOM_CUT parent … not found`, logged
`§RELOAD-FOLD worker-fail`) while the status line says **"restored N features from your last session"**. Measured: claim O PASS on
`8ba2d4ca` (status = the failure text), FAIL on main (status = "restored"); the other 7 claims identical on both.
**Rule (keeps §6.2 item 1: a load fold never aborts its caller):** the load fold's OUTCOME is data the caller can read, not an exception.
1. `_loadFold` records its result on the op-log as `lastLoad = {why, ops, missing, fids, workerFail, failed}` (one owner, every load
   path: restore / reload / importBytes / setModelKey) and logs `§RELOAD-FOLD outcome why=… ok=<bool> reason=…`.
2. The boot restore reads `lastLoad`: a load that did not rebuild (`workerFail` or `failed`) logs `§MODELLER restore fail <reason>` and
   sets the §L35 status line with that reason, exactly as the rejected promise did before §6. A missing real mesh alone keeps today's
   behaviour (a named `§RELOAD-FOLD` line, never a box; the `8ba2d4ca` boot restore did not state it either).
3. Nothing else changes: the Open chain still continues after a load fold; a commit fold still throws.
**Witnesses:** RED-first `witness_dxf_reload_double` O (FAIL on main); kept green: W-RELOAD-FOLD, W-FOLD-INCR-PARITY, W-VERIFY-INCR,
W-LINK-RIDE, W-LINK-ROWS, and reload_double R1 (a clean reload must NOT print `restore fail`).
### §6.4 RESULT 2026-12-12 — the boot restore states a model it could not rebuild again (W-DXF-RELOAD-DOUBLE 8/0)
- **Bisect** (`git bisect run`, probe = reload_double claim O, range `8ba2d4ca..51324fb2`): good `8189f97c` (#3946), `160b9ac4` (#3949);
  bad `f829bd07`, `078d697d`; **first bad `f27d8028` (#3950, §6 RELOAD-FOLD)** — today's edit-path work, as §6.4 says.
- **Fix:** `bonsai_oplog.js` `_loadFold` records `lastLoad = {why, ops, missing, fids, workerFail, failed, reason}` and logs
  `§RELOAD-FOLD outcome why=… ok=…`; `restore()` clears it first; `modeller.html` boot restore states `lastLoad.reason` with the §L35 text
  (and `§MODELLER restore fail <reason>`), the `catch` kept for a throw before the fold. No rejection reintroduced.
- **Witnesses on this change:** reload_double **8/0** (O: "Your saved model could not be rebuilt: GEOM_CUT parent … not found. Ctrl+Z removes
  its last step."; R1 clean reload still "restored", no `restore fail`); main `51324fb2` 7/1, `8ba2d4ca` 8/0. Kept green: W-RELOAD-FOLD 6/0,
  W-FOLD-INCR-PARITY 55/0, W-VERIFY-INCR / W-LINK-RIDE / W-LINK-ROWS: see the PR. Logs (private set, so not here): the nightly cache, `triage/2026-12-12-modeller/`.

## §7 DELETE-HOST — a deleted host takes its hosted fillings (owner 2026-12-12)
### §7.1 Decision and issue
Owner, asked "when a wall is deleted, should its doors and windows be deleted with it (as in Revit) or stay?": *"Go with the crowd,
easier on learning curve."* Agreed shape: **no dialog.** Deleting a host deletes the doors / windows it hosts and their openings, as
ONE undo step, and a toast names what went with an Undo action ("Deleted wall + 2 doors, 1 window · Undo"). Revit / ArchiCAD do the
same: hosted instances go with their host; Ctrl+Z restores.
**Issue:** `bonsai_oplog.js deleteFeature(fid)` undoes the feature + the rows whose `parent === fid` only. On main before #3948 a
deleted wall left its doors floating (their rows are theirs, not the wall's); since #3948 a moved wall's fillings ride its
`ride:'derived'` row, so deleting it undoes that row and the doors spring back to where they were before the wall moved (§5.6 step 2
RESULT (a)). No witness covers either.
### §7.2 The rule (one relation source: `Bonsai.relations`)
`deleteFeature(fidOrFids)` undoes, for the selected feature(s) S:
1. **Features** F = S ∪ `Bonsai.relations.rideClosure(s)` for each s in S (every filling the index says rides s, transitively), keeping
   only features whose creating row is ACTIVE. A filling is never re-derived from geometry or from `swXEdges` directly.
2. **Holes of every feature in F:** the active `GEOM_CUT` rows tied to it (`P.slide.fillingFid === f`), the cut a link names
   (`index().viaOf[f]`), and the seeded opening element the index's pair names (`pairs[].opening` guid → `__arcFidByGuid`, an active
   creating row only), with that element's own rows.
3. **Rows:** each feature's creating row + every active row whose `parent` is that feature (moves, rotates, scales, cuts on it, its
   link rows, its derived moves) — today's rule, applied to every feature of F; each hole cut + every active row that names it by
   `P.cutId` (`GEOM_CUT_MOVE` / `GEOM_CUT_RESIZE`), so no active cut-move is left naming an undone cut.
Deleting a door / window alone: F = {door}; its own hole closes (its tied cut + cut-moves), the wall stays. Deleting a feature that
hosts nothing and has no tied hole: exactly today's rows. Multi-select: ONE call over all selected ids (one plan, one history node), so
a wall and its own door selected together are one step, never a door restored floating ahead of its wall.
`deletePlan(fidOrFids)` returns the plan without writing; `deleteFeature` returns `{deleted: rows, features, fillings, holes,
openings}` and logs `§DELETE-HOST feature=<S> fillings=[…] holes=[…] openings=[…] rows=<n>` when the cascade took anything.
### §7.3 One history entry, one Ctrl+Z
`modeller_history.js` already wraps `deleteFeature` into ONE `GEOM_DELETE {featureId, rows}` node; `_restore` replays exactly `rows`
through `setUndone(rows, false)` on Ctrl+Z (every row back, nothing else) and `setUndone(rows, true)` on Ctrl+Y. The cascade only
widens `rows`. `featureId` stays the first selected id (label / thread category); `featureIds` lists all.
### §7.4 Toast
When the cascade took fillings or holes: `toast('Deleted <what> + <n door(s)>, <n window(s)>[, <n other>] · Undo')`, classes by
`IfcDoor` / `IfcWindow` / other read from the library component of each filling's insert (read BEFORE the rows are undone);
`<what>` = the selected element's class without `Ifc` / `StandardCase`, lower case ("wall"), or "<n> elements". A door alone with its
hole: "Deleted door + its opening · Undo". The action button "Undo" runs the same `doUndo()` as Ctrl+Z. A plain delete: status line
only, as today.
### §7.5 Fold
The cascade is a set of rows whose `undone` flipped — §3.2 already covers it: the incremental fold diffs active rows, removes the undone
inserts, re-folds the host-path survivors, runs the worker for the undone cuts (a wall whose last cut went flips back to the host path),
and falls back (logged) where §3.7 says. W-FOLD-INCR-PARITY gains "delete a host with fillings" + its undo, each per-fid identical to a
cold-cache full replay.
### §7.6 Witness — W-DELETE-HOST (`modeller/tests/witness_delete_host.js`; issue: "deleting a wall left its doors floating (main) /
sprang them back to pre-move positions (after #3948)")
Duplex, real Open, settle on the scene (mesh count + a position digest, stable 4 s; never by polling `oplog.length`). Pick a wall with
≥ 2 fillings from `Bonsai.relations` (most fillings; tie → lowest fid). Move it once by the Move tool's arrow nudge (commitMove, a
derived ride), select it, press the real Delete key.
- **D1** the wall, every filling of `rideClosure(wall)` and their holes are gone: no mesh for those fids, every tied cut row is undone,
  the wall's rows are undone, and no OTHER fid changed (per-fid hash). Counts from the relation index.
- **D2** a toast names the counts by class (`§TOAST` line == "Deleted wall + <doors>, <windows> · Undo" computed from the index + the
  library classes).
- **D3** ONE Ctrl+Z restores everything: per fid identical (vertex count + position hash) to the scene before the delete; one history
  node was pushed (the tree's GEOM_DELETE count +1).
- **D4** delete ONE door of another host: only that door's mesh goes and its tied cut is undone (its host wall's hole closes: the host's
  hash changes, its fid stays); the host wall stays; no other fid changes. Ctrl+Z restores it per fid.
- **D5** a wall with no fillings (and no tied cut) deletes only itself: exactly its own rows undone, one fid gone. INCONCLUSIVE if the
  building has none.
A claim that judged nothing prints INCONCLUSIVE, never PASS. RED on main first (D1 must fail there; the log is kept).

### §7 RESULT 2026-12-12 — DELETE-HOST BUILT: a deleted wall takes its doors / windows and their holes, one Ctrl+Z (W-DELETE-HOST 8/0)
- **Code.** `bonsai_oplog.js`: `deletePlan(fidOrFids)` (§7.2, read-only; fillings from `Bonsai.relations.rideClosure`, holes from
  `slide.fillingFid` / `index().viaOf` / the pair's opening guid; rows incl. `cutId` riders) and `deleteFeature` over it, logging
  `§DELETE-HOST feature=… fillings=[…] holes=[…] openings=[…] rows=n (one undo step)`. `_allGeom` rows carry their parsed params (`p`).
  `modeller_history.js`: the GEOM_DELETE node records `featureId` (first) + `featureIds`; its `rows` are the whole cascade.
  `modeller.html` `deleteSelected`: ONE `deleteFeature` over the selection (one node), classes read before the delete, toast
  `Deleted wall + 5 windows` / `Deleted door + its opening` with an **Undo** button (= `doUndo`, Ctrl+Z's path), 8 s. A plain
  delete: status line only. Help index: the Delete record carries only the name + `Del` (no behaviour text) — nothing to update.
- **W-DELETE-HOST** (`modeller/tests/witness_delete_host.js`, Duplex, real Open, settle on count + digest, Move-tool nudge = derived
  ride, real Delete key). Target picked from the index: wall 102 (IfcWallStandardCase) hosting 5 windows, cuts 221–224, 230.
  | claim | main `f27d8028` | this change |
  |---|---|---|
  | D1 wall + 5 fillings gone, holes + rows undone, nothing else changed | ❌ only 102 gone; **5 windows changed** (sprang back to pre-move) | ✅ 6 fids gone, 0 changed, 12 rows undone |
  | D2 toast by class + Undo button | ❌ no toast | ✅ `§TOAST kind=info Deleted wall + 5 windows`, button "Undo" |
  | D3 one Ctrl+Z restores per fid, one history node | ✅ (0 differ, 0→1) | ✅ (0 differ, 0→1) |
  | D4 door 38 alone: gone + its cut 232 undone, wall 37 stays (its hole closes) | ❌ cut 232 still active | ✅ 38 gone, 37 changed only, toast `Deleted door + its opening` |
  | D4b the toast's Undo button restores per fid | ❌ no button | ✅ 0 differ |
  | D5 wall 1 (no fillings, no cuts): exactly its 1 row, no cascade line | ✅ | ✅ |
  | tally | **4/4** (`RED_main_f27d8028.log`) | **8/0** (`after1.log`) |
- **W-FOLD-INCR-PARITY** + 2 steps (delete the link-ride host with its fillings, undo exactly its rows), cold-cache replay oracle:
  Duplex **59/0** (host 104: 22 rows, fillings incl. the linked pick 3, 5 holes; incremental, `flips=1`), SampleCastle **59/0**
  (host 735: 24 rows, 6 fillings incl. linked pick 4). No fallback on either delete step.
- **W-E2E-DELETE** changed with the ruling: its real click lands on wall 112 which hosts 2 fillings, so "active count −1" was the old
  rule. D2/D6 now expect the drop counted from `Bonsai.relations` + the log (not from `deletePlan`): −5, 8/0 (on this change before
  the update: 6/2, `reg_e2e_delete.log`).
- **Re-run green:** W-LINK-RIDE 8/0 (vs main's record), W-LINK-ROWS 13/0, W-LINKS-INDEX 8/0, W-RELOAD-FOLD 6/0, W-E2E-GESTURE-UNDO 6/0,
  W-E2E-INSERT-OPENING 7/0, W-E2E-SLIDE-REAL (SLIDE_BLDG=Duplex, `witness_e2e_slide_real_wall.js`) 8/0, W-UNDO-RESURRECT 5/0.
  Duplex has no seeded opening elements (`openings=[]` on every delete): that branch of §7.2 is not exercised by a building here.
- Logs: `~/.cache/author_feas/delhost/` — `RED_main_f27d8028.log`, `after1.log`, `reg_*.log`, `reg_summary.txt`.

## §8 COMMIT-TAIL — the rest of an edit after the fold (film gate (a): one edit on Terminal lands in ≤ ~0.2 s, 2026-12-12)
### §8.1 Issue, method
With the fold incremental (§3: 20 ms on Terminal) one GEOM_MOVE commit still took 0.55–0.59 s on Terminal (main `f27d8028`, probe
`~/.cache/author_feas/final/rest_probe.js` `§AF-REST`): `bonsai:oplog` listeners 227 ms, the `_geomOps()` re-read 127 ms, sign + verify
+ fold + save ≈ 50 ms, ≈ 190 ms unattributed. The owner's film declares parity with That Open's browser BIM suite; an edit must land
like theirs. **Measure first, every listener by name:** W-COMMIT-TAIL (`modeller/tests/witness_commit_tail.js`) preloads (new additive
`opts.preload` in `e2e_harness.js` = `evaluateOnNewDocument`) a wrapper on every `bonsai:oplog` / `bonsai:refold` listener at
registration, named by its file:line, plus every setTimeout / rAF / idle callback page code schedules during the step (deferred work is
attributed, never hidden). After the Open settles it wraps the commit stages (KernelOps.commitGroup / verifyFrom, `_verifyAfterCommit`,
`_foldUpto`, `foldChainToScene`, `_geomOps`, `_allGeom`, `_emit`, `_save`, HistoryBar.push, the Outliner's `_paint` / per-category
`tree()` / `_treeHtml` / `setActive`, `grid.foldFromOplog`, `decor.reapply`, `db.exec` by statement) and logs
`§COMMIT-TAIL building=<b> step=<s> listener=<file:line> ms=` / `stage=` / `deferred=`.
Each step drives the REAL UI path and is awaited to its end + one animation frame: `window.__commitMove` (the arrow-nudge / gizmo
release), `window.__doUndo` (Ctrl+Z) and `window.__deleteSelected` (Delete) — the last two exposed by this change as test hooks, as
`__commitMove` already was. **Draws are stubbed during the timed step** (`A.renderer.render` counted, not run): headless swiftshader
rasterises 35k meshes on the CPU at ~0.3 s a frame and a frame lands inside every await of a commit — that is the machine, not the app
(a real GPU: ~6 ms a pass, `docs/BrowserScaleBenchmark.md`). `RENDER=1` keeps the real draw (informational).
**Foot quirk (pre-existing, not a staleness):** the Outliner foot reads `N features 🔒 tip` with ONE space after the live paint, where
its only writer (`bonsai_outliner.js _paint`) writes two; a direct `_paint()` reads two. The writer of the one-space text was not found
(grep: one writer of the text in modeller/ + common/). Count and tip agree in every read, so the foot is compared whitespace-normalized.
The Outliner tree is compared NORMALIZED (tag + attributes + `style.cssText` + own text per element): `setActive` restores a row's style
through the style API, which re-serializes the attribute (`color: rgb(…)` vs `color:#…`) — same content, different bytes.
### §8.2 Witness — W-COMMIT-TAIL (Terminal + SampleCastle + Duplex)
Steps: **move1** one GEOM_MOVE (a fid whose ride plan is its own row and who hosts nothing) · **gesture2** two such fids, one
commitGesture · **undo** Ctrl+Z of gesture2 · **delete** the move1 fid (its row + its move row).
- **T<step>** wall (commit path end to end + one frame) ≤ 200 ms. Headline: Terminal move1 (main: commit alone 0.55–0.59 s).
- **C<step>** the op-log read the app keeps (`_geomOps()` / `_allGeom()`) equals a fresh read of the db after the step (ids, types,
  parameters, hashes, undone, gid). RED control `OPS_RED=1` (`window.__opsFlipDrop`: a missed undone flip) → C undo + C delete MUST fail.
- **R<step>** after the step settles (1.5 s), the Outliner (row count, normalized tree, foot), the history bar (`#hist-dots` text,
  `#hist-marks` count + titles), the slider (max/value) and `#rec-count` equal the same read after a FORCED full repaint (Outliner caches
  dropped + `_paint`, `HistoryBar.open()`, `syncHistory()`'s body from the op-log) — a scoped or deferred update cannot go stale unseen.
- **S<step>** the step judged something: the op-log length moved by the expected rows; otherwise INCONCLUSIVE, never PASS.
RED on main first; logs `~/.cache/author_feas/ctail/`.
### §8.3 Levers (expected — each confirmed or dropped by the §8.4 table)
- **(i) KEEP the op-log read across commits.** `_geomOps()` was memoized but dropped at every write (`_emit`, `commit`, `_setUndone`), and
  ~40 readers follow each write, so the first re-read every row (SQL scan + JSON.parse of 35k rows); undo / delete read every row twice
  more through `_allGeom()`. Keep ONE read of every GEOM row (active and undone, with gid) per db, MAINTAINED at OpLog's own writes:
  `commitGroup` → append the rows past the last id seen; `_setUndone` → flip the flags. Any other writer on the db (a BOM re-parent, the
  export seal, a test's tamper, an unknown future one) is caught by a token: SQLite `total_changes()` on this connection, recorded at
  every sync — a write OpLog did not make moves it and the next read rebuilds (`§OPS-CACHE read why=foreign-write`). sql.js `export()`
  closes and re-opens the connection (resets the counter), so `export` is watched on the db: re-arm the token when the read was current,
  drop it when not. `_geomOps()` derives the active list from the read (a NEW array per change: a holder of the old one keeps its
  snapshot); `_allGeom()` maps fresh records from it. A db replaced (open / reload / import / model key / clear) is a new read.
- **(ii) listeners do only what the commit touched** — the per-listener table decides which; never drop a repaint (R claims).
- **(iii) whatever the unattributed time turns out to be** (the table).

### §8.4 RESULT 2026-12-12 — an edit on Terminal lands in 95–196 ms (was 1.2–1.7 s); the first edit after an Open does not yet (0.6 s)
Measured headless (swiftshader, draws stubbed — §8.1) on a machine shared with other sessions' renders (load 15–25 on 20 cores): numbers move
±20 % run to run. RED = the same witness on origin/main `b638446e` + only the harness preload and the two test hooks
(`~/.cache/author_feas/ctail/RED_main_*.log`); after = this change (`final_*.log`).

**Per-listener, Terminal (ms; main → after).** Every listener of `bonsai:oplog` / `bonsai:refold`, named by registration site. The six not
listed (`edit_delta_ui.js:85`, `proj_order_ui.js:220/224`, `modeller.html:863/2482/6027`) are < 0.2 ms on both (they defer their work).
| listener | move1 | move2 | gesture2 | undo | delete |
|---|---|---|---|---|---|
| Outliner `bonsai_outliner.js:161` | 503 → 31 | 157 → 19 | 335 → 45 | 194 → 35 | 321 → 28 |
| grid `bonsai_grid.js:142` (paid the `_geomOps` re-read) | 214 → 2 | 126 → 0.7 | 236 → 0.8 | 246 → 0.9 | 252 → 0.7 |
| decor `modeller.html:720` (refold; selection outline) | 132 → 146 | 5.5 → 6.6 | 8.7 → 7.7 | 19 → 20 | 13 → 7 |
| selection repaint `modeller.html:1166` | 4.8 → 4.6 | 4.6 → 5 | 5.3 → 5 | 4.8 → 5 | 5.5 → 5 |

**Where the rest went (main, Terminal move2, 1,168 ms):** the op-log re-read 312 ms (two full scans + JSON.parse of 35,552 rows,
41 `_geomOps` calls); the Outliner painted TWICE per move (the listener + `commitMove`'s own `refresh()`), each re-opening the whole 19 MB
substrate as a SQL.Database for the Building Parts tab (216 ms) and re-building the 35k-leaf BOM tree (76 ms); `syncHistory()` labelled
every op twice per edit (the slider's hover title + the record fold: ~150–500 ms); the gate rebuilt every mesh's box from its vertices
(35,552 `computeBoundingBox`) twice per edit and rebuilt the abuts relation (50–70 ms); and — deferred, 2 s later — `kernel_ops.js`
re-sealed the WHOLE chain on a db nothing then wrote (210 ms long task) whose UPDATEs also forced the next re-read.
**Also found (pre-existing staleness, fixed):** after an Open the Outliner was stale — the STR Walker tab's geomap-audit rows were stashed
AFTER the last repaint, so the first edit rebuilt the whole 2.2 MB tree DOM (W-COMMIT-TAIL DIAG: `treesSame=false` at open-settle → `true`).

**W-COMMIT-TAIL wall (commit path + the page's own callbacks before the frame), ms — main → after:**
| step | Terminal | SampleCastle | Duplex |
|---|---|---|---|
| move1 (first edit after Open) | 2,350 → 601 ❌ | 424 → 132 ✅ | 130 → 84 ✅ |
| move2 | 1,168 → **184** ✅ | 273 → 80 ✅ | 48 → 18 ✅ |
| gesture2 (2 rows) | 1,577 → **174** ✅ | 322 → 88 ✅ | 56 → 19 ✅ |
| undo | 1,237 → **95** ✅ | 244 → 78 ✅ | 24 → 12 ✅ |
| delete | 1,710 → **196** ✅ | 231 → 77 ✅ | 30 → 11 ✅ |
| tally | 20/5 → **24/1** | 20/5 → **25/0** | 25/0 → 25/0 |
C (kept read == fresh db read), O (selection outline == fresh EdgesGeometry) and R (panels == forced full repaint, every memo dropped)
are green on every step of all three buildings; on main R was green too once the comparison was normalized (§8.1) — no staleness on main.
**RED control** `OPS_RED=1` (Duplex, a missed undone flip): C undo + C delete FAIL (and R and S with them — the Outliner reads the stale
read): 17/8 (`reg_ctail_red.log`). The claims see a wrong cache.

**Levers built (each `§COMMIT-TAIL` in the code):**
1. (i) `bonsai_oplog.js`: ONE kept read of every GEOM row per db, maintained at OpLog's writes (`_rowsAfterInsert`, `_rowsAfterFlip`), any
   other writer caught by the `total_changes()` token, `export()` watched (§8.3 i). `_geomOps()` derives the active list (a new array per
   change); `_allGeom()`, `moveDeltaFor()` (per-parent sums once per list), the commit's signed count (grown per insert) read it.
   `otherRev()` moves when a non-GEOM row may have changed — the BOM tree keys its BOM_REPARENT query on it. `deletePlan` one pass.
2. (ii) Outliner: `commitMove` / rotate / scale no longer repaint a second time (the commit's `_emit` already did, same state). Building
   Parts groups kept per (substrate bytes, name); BOM tree nodes kept per (seed, re-parent rows). `syncHistory`: the record fold is built
   when `Bonsai._records` is read; the slider's step-list title when the pointer reaches it. Selection outlines the fold took out of the
   group are put back unless their mesh changed (was: rebuilt every edit). A shifted outline for a moved mesh was tried and DROPPED:
   EdgesGeometry merges vertices on a 1e-4 m grid, so a shifted outline differed from a rebuilt one (O gesture2: 426 vs 408 positions).
3. (iii) gate: boxes kept per geometry + position version; abuts keys + a per-fid pair index built once per Open (`__saveGateInit`);
   `SdgGate.evaluate` scans linearly for ≤ 16 moved (same `hit` test, same order as the grid) and visits only the moved elements' abuts
   pairs (`rel.abutsIdx`; W-SDG-GATE A10: identical to the full scan, 120 moves). `kernel_ops.js`: no at-rest seal without a persist
   target. The §S10 ledger reads walk rows from the kept read (was a 35k-row LIKE scan, ~80 ms, 150 ms after every edit). The
   AudioContext is made at idle after the first selection (was 40–70 ms inside the first edit).
   `§MOVE-TAIL` (commitMove stage split), `§GATE-MS`, `§DECOR-REFOLD` per-entry ms, `§SEL-OUTLINE built`, `§SEL-TINT-SLOW`, `§OPS-CACHE`
   are the new `§` lines that attributed every step above.

**Open (said, not hidden):** Terminal move1 — the FIRST edit after an Open, of the witness's first pick (fid 35552, 79,510 vertices):
601 ms = its selection outline rebuilt (EdgesGeometry 128 ms — any moved selected element pays ~1.6 ms per 1k vertices, every edit) + the
session's first incremental fold + the §S10 ledger's first refresh (192 ms, lazily loads its owners; it lands before the frame only when the
headless frame is late). Next levers: build a moved element's outline off the edit (idle / a worker) and warm the ledger at Open.
Not re-derived: `commitGroup`'s gid idempotency scan (~11 ms) and `verifyFrom`'s anchor COUNT (~8 ms) are full-table reads kept on purpose
(§P8, §2). No witness named W-OUTLINER-STALL exists (the name is only a code comment, `bonsai_oplog.js`); the Outliner's own incremental
witness `bonsai_outliner_incr_live.js` serves a hard-coded `/tmp/wt-outliner-incr` tree and cannot run as is.

**Re-run, this change:** W-FOLD-INCR-PARITY Duplex 59/0, SampleCastle 59/0 · W-VERIFY-INCR 17/0 · W-DELETE-HOST 8/0 · W-RELOAD-FOLD 6/0 ·
W-LINK-RIDE 8/0 (vs `links/main_link_ride.json`) · W-LINK-ROWS 13/0 · W-E2E-GESTURE-UNDO 6/0 · W-MODELLER-GIT-HISTORY 8/0
(`NODE_PATH=~/bim-ootb/tests/node_modules` for playwright) · W-E2E-OPLOG-LOAD-NO-AUTOSAVE 11/0 · W-E2E-OPLOG-CLEAR-IDB 10/0 ·
W-E2E-SELOUTLINE 5/0 · W-E2E-SEL-TINT-REFOLD 9/0 · W-GATE-SCALE 5/0 · W-SDG-GATE 19/0 (+A10) · §GATE-SMOKE 6/0.
W-HISTORY-THREADS: 1/1 H0 INCONCLUSIVE ("could not land the two wall gestures by real input", 5 select-misses) — **identical on main**
(`main_history_threads.log`), so a pre-existing pick problem of that run, not this change. `npx eslint viewer modeller`: 0 errors on
both. `gen_manifest --check` PASS. Logs: `~/.cache/author_feas/ctail/` (`reg_summary.txt`, `follow_summary.txt`, `RED_main_summary.txt`).
After merging origin/main `4ed2b450` (GEOM_WALL, a new LEAF op — it commits through `commit()`, so the kept read covers it): W-COMMIT-TAIL
Duplex 25/0, W-DELETE-HOST 8/0, W-SDG-GATE 19/0 (`post_*.log`).
