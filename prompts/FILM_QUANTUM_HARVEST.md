<!-- COPY for reading in bim-ootb. Master copy: bim-compiler prompts/FILM_QUANTUM_HARVEST.md (BIMCompiler master @ e8a1c5810, synced 2026-12-04). Edit the master, then re-sync this copy. Full history of ERPSecurity: bim-compiler prompts/archive/ERPSecurity_full_2026-12-04.md -->
# ⚠ DO NOT REMOVE — FILM LANE "THE COPY TAKEN TODAY" (owner ask 2026-12-04: "plan for a film showing our projects are heeding the security threat warning")
**Scope:** one English explainer film showing that our team relay (shared by the ERP and the Modeller) took the "harvest now, decrypt later" warning seriously: where we were exposed, the attack run for real, the fix, what users notice (nothing), and what is still NOT covered. **PLAN ONLY: nothing is built until the owner says go.** Spec-first. Every figure comes from a named `§` line of a witness log under `scripts/film_relay_security/logs_src/`. **Read the log after every build step.**
Companions: `prompts/ERPSecurity.md` §31-§33 (the work the film narrates), `prompts/FILM_RELAY_SECURITY.md` (sibling film, same lane, same build kit), `prompts/FILM_NARRATION.md` ▶ PLAYBOOK C (explainer shape) and the CLI-in-Action house style.

## 1. What a viewer must understand (and nothing more)
1. The warning: data copied today can be opened later, once quantum computers break today's key exchange. 2. Where that hit us: the keys our relay stores on GitHub were locked by one such method only. 3. The attack, run for real: holding the broken key opens an old-style grant. 4. The fix: every new grant is locked twice (the old method plus a post-quantum one), and the same attack opens nothing. 5. Users see no change. 6. Devices from before the fix catch up on their own; the admin starts a new key period to protect new data. 7. What is NOT covered yet, said plainly.

## 2. Screenplay (PLAYBOOK C shape: before/after in the first 25 s, show then prove, one real event, the limits in the voice)
House style: split screen, the typed terminal strip above (real commands, real recorded key sounds, voice after the return key) and the REAL app window below on the data that line produced; one terminal font; the lower frame cropped to what changes; the film says once that the two frames are separate captures, not a live link. Voices: F asks what a newcomer would ask, M answers in one or two plain sentences.
| Ch | Title | T (typed, real) | L (real window) | Figures (source log line) |
|---|---|---|---|---|
| 0 | cover: two-colour card, kicker `SECURITY · CH 0`, title **The Copy Taken Today** (working title, owner picks), grey sub-line "What we changed, and what we did not" | none | none | none |
| 1 | The warning (before, ≤ 25 s) | none: one plain card (copy today -> store for years -> open later) + its source, a page READ at build time (§4 item 2) | the ERP Sales Order window in team mode, working as usual | none |
| 2 | Where it hit us | `grep -n "name: 'ECDH'" common/comm/comm_store.js` (the line that locked every grant) | the same window | the code line, as printed |
| 3 | The attack, on the old lock | the harvest test, control row: an attacker holding the device's broken key opens the old-style grant | the same window | `§PQ-PQ2 ... control classic grants 1, opened true` (`pq_witness_keygrant.log`) |
| 4 | The double lock (after) | the same attack on the new grants; then the mutant line (a fake fix is caught) | the same window | `§PQ-PQ1 2 of 2 hybrid`, `§PQ-PQ2 ... opened 0`, `§PQ-MUTANT M1 ... FAILS as it must` |
| 5 | The user sees nothing | the browser witness run on the real ERP page | the real ERP page in two browsers: pairing, sync, edit | `§PQ_GRANT mode=hybrid` x2, the same 16 green checks as before the change (`pq_team_so_browser.log` vs `pq_team_so_browser_origin_main.log`) |
| 6 | Devices from before | the KEMKEY witness: an old device publishes its key, the admin starts a new key period, the attack on it opens nothing | the same window | `§PQK-K1`, `§PQK-K3 ... attacker opened 0`, and the voice reads `§PQK-LIMIT` (the old period stays exposed) |
| 7 | The honest bill | the cost line | the same window | `§PQ_COST` (+1,464 bytes per grant, about 0.9 ms) + the NOT-covered card (§3) |
| 8 | last card | none | none | PRs #3684, #3689; the verdicts read from the build's own logs (`§PQ-VERDICT PASS 9/0`, `§PQK-VERDICT PASS 6/0`); sources READ; key-sound credit; the owner's contact in the LICENCE block |
**One real event (PLAYBOOK C rule 3):** chapter 6, the admin's new key period, shown as a before/after pair of the status line (`§PQ_STATUS newest_hybrid=false` -> `true`).

## 3. Facts and words rules (PRIME RULE: extract, never invent)
- Every spoken or shown number is resolved by `facts.js` from a log in `logs_src/`; `guard.js` fails the build when a figure has no source (planted-number control) and on banned words: "quantum-safe", "quantum-proof", "safe haven", "secure" (as a verdict), "first", "novel", "unique", "unbreakable", "live link".
- **Must be said in the voice, not only on a card:** (a) signatures are still the old kind (next slice); (b) data already sealed under an old key period stays exposed to anyone who copied it; only new periods are protected; (c) the post-quantum library is open source and not independently audited, which is why it is only ever used beside the old lock, never alone; (d) this is our test run and the in-engine attack, not an outside audit.
- No claim that any other product or vendor is exposed. No named customer, client or person. The legacy-iDempiere findings (ERPSecurity §18-§19) stay out, as in the sibling film.
- "Our projects" on screen means what is witnessed: the ERP page (browser witness) and the shared relay engine. The Modeller uses the same engine and the same wiring, but it gets on-screen time only if a Modeller team-mode witness shows `§PQ_GRANT mode=hybrid` (§4 item 4).

## 4. Open items (each named, none guessed)
1. **Owner go**, and the title (working title above; alternatives: "Harvest Now, Decrypt Later", "Locked Twice").
2. **The warning's source:** the chapter-1 card may cite only a page READ at build time (the NIST post-quantum transition guidance and FIPS 203). Dates such as "deprecated by 2030, disallowed by 2035" are printed only if that read confirms them, with the document named.
3. **Signature slice timing:** build now with (a) said as "not yet", or wait until hybrid signatures are witnessed and add a chapter. Recommended: build now; the honesty is the point of the film.
4. **Modeller on screen:** run (or write) a Modeller team-mode witness that logs `§PQ_GRANT`; until then the Modeller is named once in the voice ("the same engine"), with no window of its own.
5. **Chapter 5 capture:** `witness_team_so.js` stops at a Seatbelt click timeout that also happens on `origin/main` (ERPSecurity §32). Capture the frames from the steps before it, or fix that timeout first.
6. **Logs to copy at build time:** `pq_witness_keygrant.log`, `pq_team_so_browser*.log` (already in `logs_src/`), plus the KEMKEY witness log once PR #3689 is merged.

## 5. Build (reuse, do not rewrite)
Copy `scripts/film_cli_in_action/` -> `scripts/film_quantum_harvest/` (build.sh, facts.js, guard.js, cards.js, keys.py, k2.py, beatlen.js, narr.js, record.js, tsv.js). `facts.js` runs the typed lines for real in a pty and captures the ERP page after each line. Kokoro English (F asks, M explains); key sounds from `~/.local/share/film_narration/keys_eklee/` (CC BY 3.0, credited on the last card). Output goes to `~/Videos/`; **the film file is never pushed to GitHub, only its scripts** (house rule). Headless capture only, Xvfb, without the desktop DBus session (house rule: no dialog on the owner's screen); no GPU-heavy pages.

## 6. Status
2026-12-04: plan written. Nothing built. Waiting on the owner's go and title (§4 item 1).
