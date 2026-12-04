# ⚠ DO NOT REMOVE
**Scope:** `viewer/decoder.js` + `viewer/nlp.js` — stop the typed-NL decoder answering a question it did not understand. **Read the witness log after every run** (`node viewer/tests/witness_nlp_guard.js`); exit code alone is not evidence. Honour until this prompt is DONE.

## Why (measured 2026-12-04, node, real DBs: Terminal 48k / HHS 6.9k / Duplex / SampleHouse)
63 authored user-style questions on Terminal: **27% correct · 27% honest miss · 40% SILENT-WRONG** · 6% unmeasured.
388 single-edit typos of 22 element words in "how many Xs on level 2": **0% resolved · 0% honest · 100% silent-wrong** (the unknown noun is dropped, the storey + verb alone answer → "3,788", every element on that level).
Plain-English class name reaches exact class rows for 13/39 IFC classes (68% of elements).
Prime Directive: *non-invent*. A confident wrong answer is worse than "I don't know".

## Issues → fixes (each has a named witness test)
| # | Issue | Fix (deterministic, no LLM) |
|---|---|---|
| I1 | Unknown/typo'd word silently dropped → broad answer | **Unknown-word guard:** every content token must be known (noun/alias/discipline/storey/verb/filler/number/material). Any unknown → `kind:'none', refuse:true, unknown:[…]`, never an answer |
| I2 | Typos | **Fuzzy fix:** unknown token len≥4, same first letter (or first-two transposed), Damerau-Levenshtein ≤1, resolving to exactly ONE known word → corrected and **shown** in `desc` ("read 'dorrs' as 'door'"). Ambiguous → refuse with `suggest` |
| I3 | Vocabulary gaps (luminaire, lift, toilet, pipe fitting …; Malay pintu/tingkap/dinding…) | Explicit alias table (IFC-schema words + Malay), phrase pre-pass, and **mined from the DB**: `ctx.classes` (distinct `ifc_class`) become nouns |
| I4 | Relational / judgment / action / schedule / follow-up asked → union or all-rows answer | **Refuse with `needs`** ∈ relational·judgment·action·schedule·followup (never answered by rules; this is the LLM tier's market and the miss-log bucket) |
| I5 | Property filter ignored ("walls that are concrete" → all walls) | Material clause from `ctx.materials` (distinct `material_name` words) → `LOWER(material_name) LIKE ?` |
| I6 | Group headline sums elements ("48,428 — storeys breakdown") | Headline = number of groups ("23 storeys") |
| I7 | "fewest X by storey" ignores storeys with 0 X; empty → "— (0)" | Include zero-count storeys; no X anywhere → "No results" |
| I8 | "top floor" read as rank word "top" | `top` is a rank word only when not followed by floor/level/storey; otherwise unknown → refuse |
| I9 | No evidence of what users ask that fails | **Miss log** (local only, `localStorage bim_nlp_miss_v1`, ≤300, question text + `needs`/`unknown`, never rows, never sent). `A.nlpMissLog()` / `A.nlpMissExport()` |

## Non-goals
Relational/spatial SQL, follow-up context, name search ("room 204", "main entrance door"), hosted LLM. Refused honestly + logged; frequency decides next.

## Witness (`viewer/tests/witness_nlp_guard.js`) — each test names its issue
W-I1 typo corpus: 0 silent-wrong · W-I2 fixed typos equal the correct word's plan · W-I3 alias/Malay/class vocabulary vs ground-truth SQL · W-I4 refuse flags · W-I5 material vs SQL · W-I6 headline = COUNT(DISTINCT storey) · W-I7 fewest incl. zero · W-I8 "top floor" refused · W-REG regression gold (counts/list/neg/range/rank) vs ground-truth SQL on 4 DBs. A mutant (guard disabled) must FAIL W-I1.

## Status
**DONE and LIVE** (PR #3659, 2026-12-04): W-NLP-GUARD **48/48** + mutant killed; cross-building gold 88/92 = identical to base (the 4 reds are the stale `total cost` harness, cost moved to §COST_ONE_BASIS); 63-question probe on Terminal: silent-wrong 25 → 0 (`node viewer/tests/probe_nlp_63.js`).
Later fix: class matching moved from substring `LIKE '%light%'` (counted `IfcStairFlight`) to a **camel-word-start GLOB**; the original W-I3a truth had the same flaw — corrected to the exact class.
Known edges (unfixed): `fewest X by storey` names ONE storey when many tie at 0; area/length/volume **throws** when a building has no `qto_cache` (Terminal) → legacy fallback; names / room numbers / properties are refused and logged.
**Continues in `prompts/NLP_GUIDED_CATEGORIES.md` — its ▶▶▶ RESUME NL block is the entry point ("resume NL").**
