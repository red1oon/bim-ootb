# ⚠ DO NOT REMOVE
**Scope:** `viewer/nlp.js` + `viewer/decoder.js` — narrow the typed-NL bar to the topics it can answer exactly, by a **hybrid: pick a category (or let the verb pick it), then fill the slots from the building's own vocabulary**. Builds on `prompts/NLP_DECODER_GUARD.md` (DONE, live sw v1864). **Read the witness log after every run.** Honour until DONE.

## Owner's idea (2026-12-04) — recorded as the design intent
"Narrow the NL to the most common topics, or a hybrid NL which selects a category first before asking." Not a smaller LLM, not more regex: a **guided question** whose grammar is fixed by the category, so the unknown-word, typo and ambiguity classes that the guard only *refuses* are removed at the source.

## Why this beats "more rules" (measured, `NLP_DECODER_GUARD.md` §Why)
Of 63 authored questions the decoder answers ~49%; a further ~25 points are plain SQL on `elements_meta` (bucket A), ~10 need existing relation tables (B), 3 are viewer routing (C), ~6–8 are judgment/missing data (D). A category fixes the slot grammar: "Count" needs *what* + optional *where*; typos fuzz against a **slot vocabulary of tens of words, not the whole language**; a refusal becomes a **one-tap alternative** instead of a dead end.

## Design
1. **Categories** (chips under the bar; order = this list until the local usage log re-orders it): **Count · Show · Cost · Size** (area/length/volume) **· Most/Least · Breakdown** (by storey / discipline / material / class) **· Compare** (A vs B, level vs level) **· Find** (by name / GUID) **· Schedule** (4D tasks, only when the building has them).
2. **Category optional.** Free text still works; the verb/cue picks the category (`how many`→Count, `show`→Show…). Ambiguous → **one-tap chips** ("Count · Show · Cost?"), never a guess, never a refusal.
3. **Slots by type-ahead from the loaded building** (extracted, never invented): element words ← `ifc_class` + aliases; where ← `storey` strings; material ← `material_name` words; discipline ← DISC_MAP. Typing "do…" offers *door*; a typo cannot reach the SQL because the user picks from what exists. Malay/Swedish storey strings come for free.
4. **Follow-up carry** (`and on level 3?`, `what about the windows`): the last answered plan's category + slots are kept in memory (never stored); a follow-up that changes one slot re-runs it. No previous plan → say so.
5. **Refusals become suggestions:** `relational`→ "Compare" / "Breakdown" chips; `judgment`→ "Show the elements to review"; `unknown` word → nearest slot values; `action` → the toolbar control named.
6. **Bucket A rules** (each = one category slot, pure SQL on `elements_meta`): compare (`more X than Y`, `level 1 vs 2` → two counts), GUID lookup (22-char id → highlight + zoom), name search (`element_name LIKE`), breakdown by material / "no material assigned", `top floor` (highest storey by elevation when `storey_elevation` exists, else refuse), `qto_cache` absent → "no quantity data in this building" (no throw).
7. **Usage log** (local only, same store/rules as the miss log): which categories are answered, so "most common topics" is *measured*, not assumed. `A.nlpUseLog()` / export.

## Non-goals
Relational joins (B) and schedule SQL (tasks) are **category slots added later, building-dependent**; no LLM; no server; no new data.

## Issues → witness (each test names what it proves)
| # | Issue | Witness |
|---|---|---|
| G1 | Free text still answers exactly what it did before | W-GUIDE-REG: W-NLP-GUARD 47/47 still passes unchanged |
| G2 | Category chosen = same plan as the equivalent sentence | W-GUIDE-CAT vs ground-truth SQL, 4 DBs |
| G3 | Type-ahead offers only words that exist in THIS building | W-GUIDE-VOCAB: every offered word has ≥1 row; a word absent from the DB is never offered |
| G4 | Ambiguous cue → chips, never an answer | W-GUIDE-AMBIG |
| G5 | Follow-up changes one slot; no previous plan → honest | W-GUIDE-FOLLOW vs SQL |
| G6 | Compare / GUID / name / material-breakdown / top-floor vs SQL | W-GUIDE-A (one test each) |
| G7 | Building without `qto_cache`: message, not exception | W-GUIDE-NOQTO on Terminal |
| G8 | Every refusal offers ≥1 working alternative | W-GUIDE-ALT |
| G9 | Usage log is local, text-only, capped | W-GUIDE-LOG (no network call, no rows) |
Mutants: category→plan mapping broken must FAIL G2; type-ahead returning absent words must FAIL G3.
**Gates are correctness only (0 silent-wrong, SQL-equal). Coverage is reported, not gated** — the 63 questions are mine, not weighted by real use; the miss + usage logs supply that.
**Browser witness** (real viewer, HHS + Terminal): chip tap → answer; type-ahead; follow-up; refusal → chips. Console `§NLP_DEC` once per Enter.

## ★ Lend-back, as the owner meant it (2026-12-04): Find's selection IS the scope of the NL ask box
Owner: *in Find, clicking a category (e.g. Discipline) lists its members and each highlights on the canvas; let the NL ask box ask **against that selection**.* This supersedes "build chips": **the chips already exist — they are Find's facets** (`NF.elType`, `NF.elStorey`, `NF.elName` in `nf_isolate_drill.js` / `nf_panel_search.js`, plus the discipline / tree lens in `nf_tree_lens.js`). We add no new picker.
- **Hook (tiny, read-only):** Find publishes `A.findScope()` → `{discipline?, type?, storey?, name?}` (what is selected / highlighted *now*). The NL bar calls it if present; **if the lazy Navigate bundle is not loaded there is no scope and no load is forced** (boot-weight ratchet intact).
- **Decoder:** `decode(text, {…, scope})` ANDs the scope's facet predicates (`discipline = ?`, `storey IN`, class `LIKE`) into the plan — **facet predicates, never a `guid IN (…huge…)`** list. Text slots **narrow further**; a text slot that **contradicts** the scope (scope ELEC, text "plumbing") → one-tap chooser, never a silent override.
- **Words:** `here` · `this` · `these` · `selected` · `in it` ⇒ use the scope explicitly; with a scope active an unscoped question ("how many doors") is *also* scoped — **but never invisibly:**
  - the ask box shows a **scope chip** "In: ELEC · Level 2 ✕" (✕ clears the scope, not Find's selection);
  - **every answer states its scope** ("39 — count door · in ELEC · Level 2").
  A hidden scope is a silent-wrong generator; this rule is the point of G12.
- **Suggestions follow the scope:** the amber question band offers questions *about the selection* ("Most common element here", "Count by storey in ELEC") with green answers beside them (G11), computed within the scope.
- **Highlight stays Find's job:** the answer highlights the *narrowed* set on the canvas through the existing highlight path (mobile cap as today).
- **Unverified (read before building):** where the discipline/tree-lens selection is held (not `NF.el*`) — `A.findScope()` must read the real state, not a copy. If a selection is a free guid set (room / drill), scope by its parent facet (storey/room id), or refuse "scope too specific" — never a giant IN list.
- **Witness W-GUIDE-SCOPE (G12):** (a) with a scope, count/rank/breakdown equals ground-truth SQL on the AND of scope + text, 4 DBs; (b) no scope / Navigate not loaded ⇒ identical to W-NLP-GUARD (no regression, no load); (c) every answer string contains its scope; (d) clearing the chip ⇒ the unscoped answer; (e) contradiction ⇒ chooser. Mutant: scope silently dropped from the WHERE must FAIL (a); scope applied but not stated must FAIL (c).
- **Browser witness:** HHS — Find: Discipline ▸ ELEC (canvas highlights) → NL "how many lights" = SQL(ELEC ∧ light) with the scope chip and scope in the answer; ✕ → building-wide count.

## Chips as pre-filled slots (owner's refinement, 2026-12-04)
The user may **tap keywords first, then type on top**: tapped element / storey / discipline / material chips go straight into the decoder's slots (`ctx.preset`), and the typed text only has to supply the verb (count · cost · most · compare · show). Same plan engine, no second path.
- **Combine:** within a slot group = OR (door + window); across groups = AND (door · Level 2 · copper).
- **Two-way sync:** typing a recognised word lights its chip; tapping a chip does not require typing. Typing alone = today's behaviour.
- **Conflict:** text names a different value for a slot a chip already holds (chip Level 2, text "level 3") → one-tap "Level 2 or 3?"; never a silent override.
- **Chips come only from the loaded building** (same mined vocabulary as the type-ahead), so a missing chip tells the user the thing does not exist.
- **Why it should be more accurate:** a tapped value cannot be a typo, a synonym or a language mismatch; the free text shrinks to the verb, the part the decoder already does well.
- **Witness W-GUIDE-CHIPS (G10):** each of the 63 authored questions re-expressed as chips + a short verb equals ground-truth SQL; chip/text conflict → the chooser, never an answer; a chip absent from the DB cannot be created. Mutant: chip AND/OR swapped must FAIL.
- **Also the right shape for any later LLM tier:** chips become hard constraints, so a model only picks the verb/plan and cannot invent a slot value.

## Suggested questions with live answers (owner's refinement, 2026-12-04) — the surface the chips feed
While the user types or taps, a short list of **probable questions** appears; **tap one = ask it**. Beside each, when cheap, its **answer** appears live. **Amber band = a question you can ask (your move); green band = the answer (the system's).**
- **Where candidates come from (no LLM, no invention):** (1) prefix/type-ahead over the building's own vocabulary; (2) templates × the building's top classes/storeys/materials ("How many *doors*?", "*Doors* on *Level 2*", "Most common element", "Count by storey"); (3) the local history and usage log (frequent first). Chips already set narrow the candidates (G10).
- **The answer is the real answer:** the preview runs the same decode + SQL as the tap, so preview == result. No cache, no estimate, no "≈".
- **Cheap only:** counts, breakdown headlines, rank — count-only SQL, no 3D highlight, no guid fetch. **Cost is never previewed** (priced lazily by `A.costBasis`) → amber only, answer on tap. A list shows its count, highlight only on tap.
- **Measured 2026-12-04 (node + sql.js, real DBs, decode + formatResult incl. guid fetch, so an upper bound):** per preview — Terminal 48k: median 18.6 / max 63.5 ms; Hospital 63k: 23.4 / 36.0; LTU 125k: 41.2 / 76.8; HHS 6.9k: 2.4 / 5.4. A batch of 12: 32 ms (HHS) … 261–294 ms (Hospital/Terminal) … **511 ms (LTU 125k)**. ⇒ never compute a whole list synchronously: **top ≤5 visible only, debounced, one per animation frame / idle slice, abandoned when the user types again.** The browser (sql.js on the main thread) is slower than node — re-measure in the real viewer before fixing a budget; a preview that exceeds it is skipped (amber only).
- **Colour semantics must stay one thing:** amber already = "needs your move" (the refusal toast of NLP_DECODER_GUARD). So a refusal becomes an **amber band of alternative questions** — same band as the suggestions; green stays the answer.
- **Prior art** (named so the design is not reinvented): search-engine query suggestions with instant answers; Spotlight-style answers beside the suggestion; BI "Ask Data" suggested questions.
- **Witness W-GUIDE-SUGGEST (G11):** (a) every suggestion's preview text equals the tap's result equals ground-truth SQL; (b) every suggestion uses only words with ≥1 row in THIS building (G3); (c) cost/list suggestions show no answer until tapped; (d) typing again cancels pending previews (no stale answer shown under a newer query); (e) preview work per keystroke is bounded — measured in the real browser on LTU 125k, budget written into this spec from that number, then gated. Mutant: preview computed on a different WHERE than the tap must FAIL (a).
- **Browser witness:** type "do" → amber suggestions with green answers beside; tap one → same number in the toast; LTU 125k does not freeze while typing.

## Prior art (searched 2026-12-04; sources are the vendors' / authors' own pages, one search each — details not independently re-verified)
| Prior art | What it does | What we take / do differently |
|---|---|---|
| **ThoughtSpot Search** ([suggestion indexing](https://docs.thoughtspot.com/cloud/latest/data-modeling-index)) | Typeahead from a background index over column names, synonyms **and data values**; high-cardinality columns not indexed by default; per-column index control; ordering by index priority and **historical usage** | Same core: suggest from the data's own words. **Take:** index classes / storeys / materials / disciplines (low cardinality), **never** `element_name` (100k+ distinct); rank by the local usage log. **Differ:** vocabulary is mined from the file, not authored per column |
| **Power BI Q&A** ([tooling](https://learn.microsoft.com/en-us/power-bi/natural-language/q-and-a-tooling-intro)) | Suggested questions + keywords shown in the question box; a **linguistic schema** (synonyms, phrasings) authored and exported as YAML. The docs page points to a deprecation notice for Q&A | **Take:** synonym/phrasing tables are *data*, not code → move `ALIAS`/`MALAY` to an editable JSON (our settings-JSON-editor pattern). **Lesson:** hand-curating the schema was the cost; we auto-mine so there is no per-model author |
| **Tableau Ask Data** ([help](https://help.tableau.com/current/online/en-us/ask_data.htm)) | Suggested phrases from the most common queries; a **lens** limits the fields in play; help text says it was retired in Tableau Cloud in Feb 2024 (pages disagree) | **Take:** suggestions re-rank as the query builds; **our Find selection IS the lens** (G12) and costs the author nothing |
| **PRECISE** ([Popescu et al.](https://preview.aclanthology.org/moar-dois/C04-1021.pdf)) | A class of *semantically tractable* questions answered with a soundness guarantee; everything outside is **rejected**, not guessed | This is the NL_DECODER_GUARD philosophy exactly: sound before complete. Reported >80% tractable / 93.8% on ATIS there — a different corpus, **not** evidence for our number |
| **NaLIR** ([Li & Jagadish](https://dblp.org/rec/conf/sigmod/LiJ14)) | Interactive NLIDB: when a mapping is ambiguous it **asks the user to choose** before generating SQL | Our scope chooser and the amber one-tap chips |
| **Our own tree** | Find **Ask mode** (`find_ask.js` CATALOG + answer contract + xlsx) | The home for this UI (see "Where it lives") |
**Honest read:** two of the three commercial "ask your data" products above carry deprecation/retirement notes; I did not verify why. The risk they illustrate is a *curation burden* (lenses, linguistic schemas) — our design must stay zero-authoring: mined vocabulary, selection-as-lens, usage log as the ranker. Where they used statistical NLP to map free text, we confirm every mapping with a tap.

## Where it lives — converge on the Find panel's Ask mode (owner, 2026-12-04: "somewhat like the Find Panel … borrow back the idea")
**Prior art already in our own tree** (read 2026-12-04, `prompts/FIND_ASK_ANSWERS.md`, `viewer/find_ask.js`, `viewer/nf_panel_search.js`): the Find panel's **Ask mode** is already a *pick-the-question* surface — a canned `CATALOG` (clash_pair · schedule_4d · cost_total · largest_room · exit_path · counts), typed/voice/chip text selecting entries by keyword, an **Answer contract** (`verdict OK|INCONCLUSIVE|VACUOUS`, `evidence` § lines, `sources`, never a fake 0), an Answers list of cards, **Save → .xlsx** for the user's own AI ("answer only from this file, cite the evidence"), facet pickers (element type, storey), hint chips, and nearest-match suggestions on zero results. `cost_total` already calls `BimDecoder.decode` — **same decoder**.
- **Do NOT build a third surface.** What Ask lacks is questions **generated from the building's own words** (the decoder's count / show / most / compare / breakdown) with **live answers beside them**. That is the gap this spec fills.
- **Split:** the **question generator + cheap previews = pure functions in `decoder.js`** (boot-loaded, node-testable, W-NLP-GUARD style). The **Find panel Ask mode renders** them (amber question band, green answer band, Answers list, xlsx Save). The NL bar keeps type-and-Enter and gains a small suggestion dropdown from the same generator later.
- **One answer shape:** the guard's refusals map to the contract's `INCONCLUSIVE` (precondition missing, named) so NL bar and Find speak one language; the contract's `evidence`/`sources` are the Prime-Directive trace for every suggested answer.
- **Hard constraint — boot weight:** the Find panel is the lazy Navigate bundle. The NL bar must NOT pull it in at boot (CI `W-BOOT-WEIGHT` ratchet). So the generator lives in `decoder.js`, never in the Navigate bundle.
- **Coordination:** `navigate_find.js` + `nf_*` were mid-change in another lane (FIND_LENS_DEPTH_MODEL / history scrubber) per notes — re-read their current state and sequence with that lane before touching them. Not touched by this spec.
- **Open decision (owner):** chips + suggestions in **Find Ask mode (recommended: gets xlsx + evidence)** vs the always-on NL bar.

## Open decision (recommendation given)
Should the category chips be always visible or appear on focus? **Recommend: visible under the bar, collapsed to a single "Ask ▾" pill on mobile** (reuse the pill-registry + Lucide icons, `feedback_pill_icon_consistency`).

## Status
SPEC written 2026-12-04.
**G12 (Find selection = scope) BUILT 2026-12-04, sw v1865:** `decoder.js` `ctx.scope` (facet predicates, conflict → `needs:'choose'`, scope words → `needs:'scope'`, every answer states ` · in <scope>`); `nf_panel_search.js` `A.findScope()` (read-only, one additive block, raw codes from `NF._selDiscs/_selStoreys` + `elType/elStorey/elName`); `nlp.js` amber scope chip (✕ = ask building-wide), sticky chooser, event-driven redraw (no timer). **W-GUIDE-SCOPE 34/34** (S1-S16 vs independent SQL on Terminal+HHS, discriminating scopes only) + mutants M1 (scope dropped) and M2 (scope not stated) detected; W-NLP-GUARD still 47/47. **Browser-witnessed on HHS:** Find ▸ Level 2 (canvas highlights) → chip "In: Level 2 ×" → "how many columns" = **85 — count column · in Level 2** (SQL 85); × → 257 building-wide; Find ▸ Level 3 + typed "level 1" → chooser (2 amber buttons) → building-wide → 43 (SQL). One log line per ask, no console errors.
**G11 (suggested questions + live answers) BUILT 2026-12-04:** `decoder.js` `suggest()` / `previewOf()` (pure; candidates from the building's classes × storeys, only class×storey cells that HAVE rows, prefix searches ALL classes, usage-ranked, decode-validated so never a dead end; cost never previewed, list previews its COUNT only); `find_ask.js` appends them as amber rows after the grammar's six (CATALOG + grammar untouched) with a green preview beside each — one preview per animation frame, a newer keystroke cancels the rest, previews keyed by scope; a tapped row runs `runDq` in the Answer contract (OK / VACUOUS / INCONCLUSIVE, `§ASK_DQ_PLAN` = SQL evidence); local usage log `bim_nlp_use_v1` / `A.nlpUseLog()`. **W-GUIDE-SUGGEST 16/16** + mutants M1 (validation removed) / M2 (preview ignores scope). **Browser-witnessed on HHS:** Find ▸ Ask lists amber questions with green answers (1.5–2.9 ms per preview); tap = answer card with the plan as evidence; typing "wal" filters; Find ▸ Level 2 → the suggestions and answers become "· in Level 2".
**Two real defects found by the witnesses/browser and fixed:** (1) `LIKE '%light%'` counted IfcStairFlight/IfcRampFlight (f-LIGHT) → class matching is now at a camel-word start (GLOB); the earlier W-I3a truth had the same flaw and passed vacuously; cross-building gold unchanged 88/92. (2) In Ask mode the typed question became `A.findScope().name`, scoping every answer to "wal" → the name filter is ignored while Ask is active.
**Not built yet:** remainder (category chips, type-ahead, suggested questions + live answers, follow-up carry, bucket-A rules, usage log). Room / Material / Phase axes give no scope (no facet held) — NL asks building-wide there.
