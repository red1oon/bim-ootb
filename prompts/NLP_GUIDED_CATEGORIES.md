# ⚠ DO NOT REMOVE
**Scope:** the typed-NL path — `viewer/decoder.js` (decode · guard · scope · suggest/preview), `viewer/nlp.js` (NL bar), `viewer/find_ask.js` (Find ▸ Ask mode), and ONE read-only hook in `viewer/nf_panel_search.js` (`A.findScope`). Goal: users harvest answers about **their own project** conversationally with **no LLM, no server, no cost** — deterministic, exact, air-gapped. Sibling spec: `prompts/NLP_DECODER_GUARD.md` (the refuse-don't-guess guard, LIVE). **Read the witness log after every run — the exit code is not evidence.** Honour until DONE.

## ▶▶▶ RESUME NL — read this block first (state as of 2026-12-04)
**Read order:** this block → `NLP_DECODER_GUARD.md` (§Why, 4 KB) → memory `project_typed_nl_decoder.md` + `reference_bot_merge_deploy.md`.

**LIVE on github.io (all merged, deployed, sw v1868; G7 → sw v1869, see the G7 row):**
| Piece | PR | What it does | Proof (run from repo root) |
|---|---|---|---|
| Guard | #3659 | unknown word / relational / judgment / action / schedule / follow-up → **refused with a `needs` tag**, never a guess; aloud typo fix (len≥5, unique, d≤1); vocabulary mined from the DB (`ctx.classes/materials`) + Malay; group headline = group count; "fewest" includes zero storeys; local **miss log** `A.nlpMissLog()/nlpMissExport()` | `node viewer/tests/witness_nlp_guard.js` → 48/48 + mutant |
| Scope (G12) | #3663 | **Find's selection is the scope of the NL question**: `A.findScope()` → decoder `ctx.scope` (facet predicates, never a guid list); amber scope chip "In: Level 2 ×"; **every answer states its scope**; contradiction → sticky 2-button chooser | `witness_nlp_scope.js` → 34/34 + 2 mutants |
| Suggest (G11) | #3665 | Find ▸ Ask lists **amber data questions with the live green answer beside each** (appended after the grammar's six; CATALOG/grammar untouched); tap = answer card in the Answer contract (`§ASK_DQ_PLAN` = SQL evidence); local usage log `A.nlpUseLog()` | `witness_nlp_suggest.js` → 16/16 + 2 mutants |
| No-quantity (G7) | this PR | a quantity the file lacks → refused `needs:data` (no `qto_cache` / no unit rows); no matching rows → "No results", not "0 m"; suggest offers only units a class has | `witness_nlp_noqto.js` → 8/8 + mutant |
Coverage probe (not a witness): `node viewer/tests/probe_nlp_63.js` over `viewer/tests/data/nlp_probe_63.json` — Terminal today: **29 ANS · 3 EMPTY · 31 REFUSE · 0 ERROR · 0 silent-wrong** (was 3 ERROR before G7; HHS: "pipe length" 0 m → No results, volume → refused). The 63 questions are **mine**, not weighted by real use.
Regression gold (88/92 = the unchanged base; the 4 reds are the stale `total cost` harness since cost moved to §COST_ONE_BASIS; 0 storey drift): `~/bim-compiler/sandbox_nlp/cross.js` copied, with `require('./decoder.js')`→`viewer/decoder.js`, `better-sqlite3` from `~/bim-compiler/node_modules`, buildings dir `~/bim-compiler/deploy/buildings`.

**NEXT, in order (each = a slot/rule + a named witness vs independent SQL + a mutant; spec-first):**
1. ✅ **G7 done** (§G7 below) — **start at 2.**
2. **Follow-up carry** (`and on level 3?`, `what about the windows`): keep the last answered plan's slots **in memory only**; a follow-up changes one slot and re-runs; no previous plan → say so (G5). Today refused as `followup`.
3. **Bucket-A rules**, pure SQL on `elements_meta` (G6): compare (`more X than Y`, `level 1 vs 2` = two counts), GUID lookup (22-char id → highlight + zoom), name search (`element_name LIKE`, **never index element names**), breakdown by material + "no material assigned", `top floor` (highest storey by `storey_elevation` when present, else refuse).
4. **Refusals → one-tap alternatives** (G8): relational → Compare/Breakdown; judgment → "show the elements to review"; unknown word → nearest slot values. Only the scope chooser does this today.
5. **NL bar suggestion dropdown** from the same `suggest()` (the generator already lives in `decoder.js`; only Find ▸ Ask renders it today).
6. **Read the logs from REAL use before building more:** `A.nlpMissLog()` (what was refused, by `needs`) and `A.nlpUseLog()`. The relational share of the miss log decides whether an LLM tier is worth building at all (ladder below). Pareto is **unmeasured** until then.
Deferred unless usage asks: category chips / keyword chips (Find's facets already are the chips). Move `ALIAS`/`MALAY` tables to an editable JSON (Power BI "linguistic schema" lesson).

**DON'T REDO / settled decisions:** no LLM first — refuse, don't guess (PRECISE philosophy) · the **scope is never invisible** (chip + stated in every answer; a hidden scope is a silent-wrong generator) · **amber = your move (a question you can ask), green = the system's answer** · the generator/previews are **pure functions in `decoder.js`** (boot-weight ratchet `W-BOOT-WEIGHT`: the NL bar must not pull in the lazy Navigate bundle) · **Find ▸ Ask is the home** for the suggest UI (CATALOG + Answer contract + xlsx) — do not build a third surface · a cost is **never previewed** (priced lazily by `A.costBasis`), a list previews its **count only** · scope by **facet predicates**, never `guid IN (…)` · Room/Material/Phase axes hold no facet → no scope (NL asks building-wide).
**LLM ladder (only if the miss log justifies each rung; every rung ranks/selects and the user confirms — a model never writes SQL or numbers):** rules+suggestions (now) → char-n-gram match of a free sentence to the nearest catalogue question (KBs, no model) → small embedding model (~25 MB) ranking catalogue questions → LLM that picks a catalogue tool + typed slots only. Hosted-POC → download → paid tiering was discussed and **held**.

**GOTCHAS (each cost real time):**
- **Tests must be DISCRIMINATING:** a scope/filter that equals the whole building proves nothing — S1 passed vacuously until rewritten. **Truth must be independent SQL** — W-I3a's truth (`%light%`) shared the decoder's flaw and passed vacuously; the real bug (`'%light%'` counted `IfcStairFlight` — f-LIGHT) is fixed by matching at a **camel-word start** (`GLOB '*L[iI][gG]…*'`; all 42 DBs use `IfcCamelCase`). Every witness has a **mutant that must FAIL**.
- **Refusal cues are read BEFORE typo-fixing** ('rooms'→'roofs'); fuzzy needs **len≥5** ('room'→'roof'). **While Ask mode is active the search box is the QUESTION, not a name filter** — `A.findScope()` ignores it (typing "wal" once scoped every answer to "wal").
- **Release:** `sw.js` is GENERATED from `viewer/modules.json` — `node scripts/gen_manifest.js --write viewer` bumps `cacheVersion` itself (hand-editing sw.js fails CI `W-MANIFEST-ROUNDTRIP`; its erp claim C9 fails locally on clean main too). `?v=` tags in `viewer.html`/`main.js` = `sha256(file)[:8]`. **Auto-merge fires the moment CI is green → push the whole change in ONE push** (a late commit missed #3661 and needed #3663). A bot merge starts **no deploy**: `gh workflow run "Deploy to GitHub Pages" --ref main`, then verify **behaviour strings** on the live files (the Pages build minifies — comment greps return 0).
- **Real-browser recipe** (the headless `witness_find_ask_answers.js` cannot run here — its websocket closes): `python3 -m http.server 8137` at the repo root (kill with `pkill -f "[h]ttp.server 8137"` — the bare pattern kills its own shell) → `http://127.0.0.1:8137/viewer/viewer.html?db=../buildings/HHS_Office_Federated_extracted.db&bld=HHS_Office_Federated` → clear service workers + caches via JS, reload → pill **Menu → Navigate → Find / Navigate**, **Ask** tab ≈ (1133, 97) (use `find` refs, blind coordinates misfire) → `toggleNlp()` opens the NL bar. Check the console for one `§NLP_DEC`/`§NLP_REFUSE` per Enter.
- Work in a worktree (the hook blocks `~/bim-ootb/`); never `git stash`.

**Known edges (unfixed):** `fewest X by storey` names ONE storey when many tie at 0 · the suggest list can offer a low-value `Unknown` storey · desc shows joined class tokens (`wallstandardcase`) — cosmetic · names, room numbers, properties (fire rating) are refused and logged · Find-Ask witness unrunnable headless · the existing grammar rows are untouched but that witness has not re-confirmed them.

## G7 — no quantity data → say so (spec 2026-12-04)
- **Issue (measured):** Terminal / Duplex / SampleHouse have **no `qto_cache`** → "total area of walls" built SQL on a missing table → `formatResult` **throws** → the NL bar's catch fell into the legacy regex (a guess), Find ▸ Ask raised. HHS has `qto_cache` with `M2`/`M`/`EA` but **no `M3`** → "volume of the slabs" answered **"0 m³"** — absence of data shown as a zero = silent-wrong.
- **Rule:** the caller mines `ctx.qtoUoms` = `SELECT DISTINCT uom FROM qto_cache` (`[]` when the table is absent). Given, and the asked unit is not in it → `refuse('data', 'this building has no <dim> quantities …')` naming what DOES work (counts). `ctx.qtoUoms` omitted → old behaviour (pure default). No SQL is planned for a refused quantity.
- `needs:'data'` goes to the miss log (it tells which quantities users want that the files lack). Suggest: decode-validation drops refused quantities, but a class with take-off rows in ANOTHER unit was still offered (HHS "total area of members" — members are lengths: a dead end) → callers also mine `ctx.qtoCells` = `{class\u0001uom: rows}` and suggest offers `total area of X` only with an `M2` cell, else `total length of X` with an `M` cell (caught by W-GUIDE-SUGGEST B, which failed before this).
- **Witness `witness_nlp_noqto.js` (W-NLP-NOQTO):** Q1 no-qto DBs (truth = `sqlite_master` here): area/length/volume → `needs=data`, no SQL · Q2 HHS volume → refused (truth `COUNT(uom='M3')=0`) · Q3 HHS area/length still answered and == independent `SUM(qty)` (discriminating: no over-refusal) · Q4 no qto question suggested on a no-qto DB · Q5 both callers (`nlp.js`, `find_ask.js`) pass `qtoUoms` · Q6 a quantity whose filter matches **no take-off rows** (HHS "pipe length": IFC2x3 has no pipe class, only `IfcFlowSegment`) → "No results — …", not "0 m" (truth: matching rows = 0); a synonym pipe→FlowSegment is NOT added (FlowSegment includes ducts) · **MUT:** rule removed → Q1 must FAIL (throws), else INCONCLUSIVE.

## Design (kept, trimmed)
- **Categories** are a *cue*, not a UI the user must use: the verb picks them (`how many`→Count, `show`→Show, `cost`, `area`, `most`, `compare`, breakdown, find-by-name/GUID, schedule). Ambiguous cue → one-tap choice, never a guess.
- **Slots** come only from the loaded building (classes, storeys, materials, disciplines — extracted, never invented); a tapped/suggested value cannot be a typo or a language mismatch.
- **Suggested questions:** candidates = templates × the building's own classes/storeys (only class×storey cells that HAVE rows), prefix search over ALL classes, ranked by the local usage log, **decode-validated so never a dead end**. The preview runs the same decode + SQL as the tap (**preview == result**, no cache, no "≈"). Measured: 1.5–2.9 ms per preview in the browser on HHS; node worst case 12 previews = 511 ms on LTU 125k → **one preview per animation frame, only rows on screen, a newer keystroke cancels the rest, previews keyed by scope**. Re-measure in the browser on LTU 125k before fixing a hard budget (still open).
- **Scope (G12):** Find publishes `A.findScope()` → `{disciplines, storeys, type, name}` (raw codes from `NF._selDiscs/_selStoreys` + `elType/elStorey/elName`; `NF` is private to Find's closure, so this one additive block is the only way out). With a scope an unscoped question is also scoped — visibly. `here/these/selected` with no scope → refuse `needs:'scope'`.

## Backlog table (G# = witness id)
| # | Issue | Status |
|---|---|---|
| G1 | free text answers exactly as before | ✅ `witness_nlp_guard` unchanged |
| G3 | suggestions use only words with rows | ✅ suggest B |
| G9 | usage log local, text-only, capped | ✅ `bim_nlp_use_v1` (no export button yet) |
| G11 | suggested questions + live answers | ✅ |
| G12 | Find selection = scope | ✅ |
| G5 | follow-up carry | ⬜ NEXT 2 |
| G6 | compare / GUID / name / material-breakdown / top-floor | ⬜ NEXT 3 |
| G7 | no `qto_cache` / no unit rows → message, not exception or "0" | ✅ `witness_nlp_noqto` 8/8 |
| G8 | every refusal offers a working alternative | ⬜ NEXT 4 |
| G2/G4/G10 | category chips / ambiguity chips / chips-as-slots | ⏸ deferred (Find facets are the chips) |
**Gates are correctness only — 0 silent-wrong, SQL-equal. Coverage is reported, not gated.**

## Prior art (searched 2026-12-04; vendor/author pages, one search each, not independently re-verified)
- **ThoughtSpot** [suggestion indexing](https://docs.thoughtspot.com/cloud/latest/data-modeling-index): typeahead from an index of column names, synonyms **and data values**; high-cardinality columns not indexed; ordered by historical usage → *we mine the file's own words, rank by the local usage log, never index element names.*
- **Power BI Q&A** [tooling](https://learn.microsoft.com/en-us/power-bi/natural-language/q-and-a-tooling-intro): suggested questions + an **authored** linguistic schema; its docs point to a deprecation notice → *synonym tables as editable data; stay zero-authoring.*
- **Tableau Ask Data** [help](https://help.tableau.com/current/online/en-us/ask_data.htm): suggestions from common queries; a **lens** limits the fields (help text says retired Feb 2024; pages disagree) → *our Find selection IS the lens.*
- **PRECISE** [paper](https://preview.aclanthology.org/moar-dois/C04-1021.pdf): answers a tractable class with a soundness guarantee, **rejects** the rest → *the guard's philosophy; its >80% / 93.8% are a different corpus, not evidence for ours.*
- **NaLIR** [paper](https://dblp.org/rec/conf/sigmod/LiJ14): asks the user to choose when a mapping is ambiguous → *our chooser.*
- **Our own tree:** Find ▸ Ask (`find_ask.js` CATALOG + Answer contract `OK|INCONCLUSIVE|VACUOUS` + xlsx) — the home of the suggest UI; guard refusals map to `INCONCLUSIVE`.
