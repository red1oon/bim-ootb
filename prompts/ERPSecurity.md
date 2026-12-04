<!-- COPY for reading in bim-ootb. Master copy: bim-compiler prompts/ERPSecurity.md (BIMCompiler master @ e8a1c5810, synced 2026-12-04). Edit the master, then re-sync this copy. Full history of ERPSecurity: bim-compiler prompts/archive/ERPSecurity_full_2026-12-04.md -->
# ⚠ DO NOT REMOVE — ERP SECURITY LANE (alias: **'resume security'**)
**Scope:** defensive security of the ERP (iDempiere/ADempiere legacy AND the SQLite twin), with emphasis on **business-logic and data-borne code**, not only code CVEs. Everything here is for systems the owner controls. No tool in this lane is pointed at a third party.
**Read the log after every run.** Exit code is not evidence. Spec-first: no implementation, including test code, without a section. Honour this block until the lane is DONE.
**Prime rule (CLAUDE.md): EXTRACT, never invent.** Every inventory row traces to a DB row or a `file:line`. Every invariant comes from legacy behaviour or the documented iDempiere model. **Twin rule:** a divergence between SQLite and legacy is fixed on the SQLite side; an exemption exists only in the owner's own words.
**Full history:** `prompts/archive/ERPSecurity_full_2026-12-04.md` (verbatim, 489 lines). This file keeps state, decisions, limits and the plan. `archive §N` = section N there.

---
## ▶ RESUME HERE (2026-12-04) — keywords **'resume security'** (this file) and **'resume relay'** (relay + film; memory `reference_resume_relay.md`)
- **Built, witnessed, merged on bim-ootb main:** e-invoice reader fuzz + 4 crash fixes (#3592); legacy witness repair (#3596); opaque pipe, join lane, key ring, real-GitHub measurement (#3597); phone-page switch (#3603); signed rollover note after a deadlock was found (#3613); persistent name map F1 (#3614); scale measurement F2 (#3618, merged 2026-12-02, state checked 2026-12-04); post-quantum hybrid key grants (#3684, merged 2026-12-04).
- **Open PRs:** none known on this lane (re-check with `gh pr list` before trusting this line).
- **2026-12-04:** KEMKEY built and witnessed (§33, bim-ootb #3689): devices enrolled before #3684 publish their own KEM key; the admin's explicit `pqRotate()` opens a hybrid key period. Next: hybrid ML-DSA signatures, books first.
- **Spec-only on this side:** §20-§30 relay design, `prompts/FILM_RELAY_SECURITY.md` (film spec, nothing built), `prompts/FILM_QUANTUM_HARVEST.md` (post-quantum film plan, waits on the owner's go and title), `scripts/film_relay_security/logs_src/` (evidence logs; its README gives the command per log).
- **Claim limit now:** no "quantum-safe", "safe haven" or "scalability" line may be printed (see Limits).
- Docker `postgres` (databases `idempiere`, `idempiere_pilot`) was up 2026-12-02: read-only SELECTs only. Real GitHub test relay: private `red1oon/bim-teams-pipe` (token from `gh auth token`, never written to a file; delete only the branches a run created).

---
## Sections (§ numbers are stable; every old link `ERPSecurity.md §N` lands on a row)
| § | Title | Status | Key number / verdict | PRs | Pointer |
|---|---|---|---|---|---|
| 1 | Origin and evidence | paper | ARTEX lesson: repo clean, behaviour in a prebuilt image; no published iDempiere rule/callout backdoor found (UNVERIFIED as history); CVE-2007-4050 (ADempiere SourceForge bug #644, a bug id not a PR) precedent | - | archive §1 |
| 2 | Executable-in-data surfaces S1-S8 | RESULT (source read, iDempiere `87968daa73`) | S1 AD_Rule script, S2 login rule, S3 table validator, S4 callout script, S5 script process, S6 `@SQL=`, S7 2Pack, S8 script cache; twin models none of S1-S5, 148 `@SQL=` defaults | - | archive §2 |
| 3 | The layer above (L1 inventory, L2 divergence, L3 invariants) | DESIGN | scanners read code; this layer reads dictionary and books | - | archive §3 |
| 4 | Witness claims W-SEC-1..5 | SPEC | W-SEC-1/2 run (§17); W-SEC-3 expected FAIL; W-SEC-4 extracted (§17); W-SEC-5 invariants not derived | - | archive §4 |
| 5 | Invariant candidates | SPEC (not derived) | do not implement from the list; each needs a legacy fact and an X-of-N denominator | - | archive §5 |
| 6 | Pentest tooling decision (ARTEX) | owner answer | do not use ARTEX; use ZAP, Nuclei, nmap, sqlmap, ffuf, Dependency-Check, Semgrep (verify each before install); LLM never gives the verdict | - | archive §6 |
| 7 | Do-not list | RULES | kept in full below | - | archive §7 |
| 8 | Open questions | RESULT | which app: none (owner 2026-11-22); Postgres blocker gone (§17) | - | archive §8 |
| 9 | Community / consultancy offer | proposal, not built | 7 offer items; claims only for what a witness proves | - | archive §9 |
| 10 | UAT vs security, threat list | RESULT | UAT is functional, not security; 6 ranked threats | - | archive §10 |
| 11 | Secrets scan of both repos | RESULT | gitleaks, 1,903 + 30 findings, 0 credible secrets; `internal/OCI_SETUP.md` publishes tenancy identifiers | - | archive §11 |
| 12 | Learning points | paper | 7 points (clean repo is not clean behaviour; anecdotes are not benchmarks) | - | archive §12 |
| 13 | Pentesting our own framework | SPEC | 4 ranked surfaces; W-SEC-7..10 specced | - | archive §13 |
| 14 | W-SEC-7 slice 1 spec | SPEC | e-invoice reader fuzz, no door registry exists so coverage is printed | - | archive §14 |
| 15 | W-SEC-7 slice 1 result | RESULT | FAIL judged=47 failed=4 (2 code-point, 2 recursion); control and mutant ok | - | archive §15 |
| 16 | Reader crashes fixed | RESULT | PASS judged=48 failed=0; pre-fix mutant fails 4 of 4 | #3592 | archive §16 |
| 17 | Sink map, W-SEC-1/2/4, 2Pack finding | RESULT | 83 sinks, 14 DROP; legacy 778 rows; pilot has exactly 1 extra (login rule, traced); Pack In SQL reach read from code, unwitnessed | - | archive §17 |
| 18 | Hole sweep of our legacy iDempiere | RESULT (read-only) | default admin passwords, plaintext, no lockout, LAN-open WebUI = critical chain (reasoned, not exercised); nothing changed | - | archive §18 |
| 19 | Code audit: password reset and email | RESULT (source read) | C1 reset on name+email only, C2 no server limit, C3 all-tenant reset, C4 public verify code (latent), C5-C7 low; inbound mail is a stub | - | archive §19 |
| 20 | Relay and op-log threat model | PAPER | 12 threats; metadata T2 NOT STOPPED; T10 device compromise inherent; T5/T6/T7 unverified | #3596 | archive §20 |
| 21 | Design D-1 / D-2 (opaque chunks) | DESIGN | D-1 first; D-2 (threshold sharing) optional; W-SEC-9a-e specs | - | archive §21 |
| 22 | W-SEC-9c on the current relay | RESULT | FAIL judged=4 failed=3 (kid in 18/18 names, 5 sizes, person name in 1/18); business canary hidden | - | archive §22 |
| 23 | D-1 opaque pipe built (flag, default OFF) | RESULT | W-OPAQUE PASS 16/16, mutants 3; metadata opaque PASS 7/7; 18 -> 21 objects, 1.6x bytes | #3597 | archive §23 |
| 24 | Lane-key distribution (option B) | DESIGN | invite `space.J`, join lane, lane key from epoch key, SAS code | - | archive §24 |
| 25 | Join lane built | RESULT | W-JOIN PASS 12/12, mutants 2/2; owner condition "hassle free and transparent" checked | #3597 | archive §25 |
| 26 | Opaque relay measured on real GitHub | MEASURED | requests x1.15, commits x1.04, wall x1.10, cold start x1.21, bytes x2.95/x4.90; chunk 16 KiB | #3597 | archive §26 |
| 27 | Phone page wired (real clicks, real GitHub) | RESULT | opaque PASS 20/20, classic 16/16; 12 blobs of 16,384 B, no kid | #3603 | archive §27 |
| 28 | Merge record | record | 4 PRs merged; CI caught a cache-bust miss; checklist item kept below | #3592 #3596 #3597 #3603 | archive §28 |
| 29 | Epoch-rotation drill | RESULT | DEADLOCK found and fixed (signed rollover note); real GitHub PASS 6/6, mutant 1/1 | #3613 | archive §29 |
| 30 | F1 name map, F2 scale | RESULT | F1 reload 10 -> 0 opened; steady visit flat (5 reads); cold start linear (442 reads, 7.2 MB at 100 stations) | #3614 #3618 | archive §30 |
| 31 | Post-quantum hybrid grants | SPEC | ML-KEM-768 + ECDH P-256; W-PQ1-6; positioning rule "build -> witness -> say" | - | archive §31 |
| 32 | Post-quantum result | RESULT | W-PQ PASS 9/9, 2 mutants; KEYGRANT 1,470 -> 2,934 B; team_keys PASS 46, mutants 9/9 | #3684 | archive §32 |
| 33 | KEMKEY: upgrade devices enrolled before §31 | SPEC + RESULT | W-PQ-KEMKEY PASS 6/6, 2 mutants; pre-#3684 engine reads the new ledger with 0 differences | #3689 | §33 below |

## §33 KEMKEY: upgrading devices enrolled before §31 (2026-12-04; owner: "proceed"; spec written before code, result below)
- **Issue:** a device enrolled before #3684 has no roster KEM key, so every grant to it stays classic, and a classic grant opens with the ECDH key alone (W-PQ PQ4).
- **Design (as built, bim-ootb #3689):**
  - Identity op `KEMKEY {kid, kem_pk}`. Only the device itself may write it, once, while not revoked and with a valid key. Refusal reasons: `kem-not-self`, `no-device`, `revoked`, `bad-kem`, `kem-exists`.
  - It sits on its OWN record (`kemUU`) and reads the device record, so the fold places it after the device's ENROLL, and nothing on the device record chains after it.
  - The engine publishes it once per device at a visit (`§PQ_KEMKEY`).
  - `pqStatus()` (`§PQ_STATUS`) says whether ANY classic grant exposes the newest key period.
  - `pqRotate()` (`§PQ_ROTATE`) is admin-only and **explicit, not automatic**: on the opaque relay a rotation needs the rollover note, which is not wired yet (NEXT, F4).
  - **Correction to §32:** the roster no longer requires the recipient's roster KEM key before a hybrid grant (only the recipient can use `kem_ct`), so no grant depends on a KEMKEY.
- **Two defects found while building, both fixed before merge:**
  - **(a)** On the device record, an engine that predates KEMKEY dropped every later grant (and would have dropped a later revoke) to that device. Moved to its own record.
  - **(b)** On its own record with no read of the device record, a KEMKEY could fold BEFORE the ENROLL and be refused `no-device`. It now reads the device record.
- **W-PQ-KEMKEY** (`common/tests/witness_pq_kemkey.js`, log `scripts/film_relay_security/logs_src/pq_witness_kemkey.log`, read): **PASS judged=6, mutants 2/2.**
  - K1: exactly one KEMKEY per visit sequence.
  - K2: the four refusals, each with its reason.
  - K3: after `pqRotate` the harvest attacker opens 0 grants of the new period.
  - K4: a device with no KEM seed stays classic, is logged, and `newest_hybrid` stays false.
  - K5a: the pre-#3684 engine (0c84e814) syncs the new ledger with 0 differing verdicts and places no KEMKEY.
  - K5b: the #3684 engine (8b1a2a13) differs ONLY on hybrid grants to upgraded devices, a transient limit until those pages reload.
  - Mutants: the roster accepting any author is caught by K2; skipping the self-publish is caught by K1.
- **Regressions:** unchanged (W-PQ 9, join 12, rotation 6, unwrap_memo 5, read_scope 41, opaque 17, cl3 16, team_keys 46 with the old engine, relay_metadata the same rows). The stand-in hosts of unwrap_memo and read_scope now enroll with `kemPub`, as the real hosts have since #3684.
- **Limit (printed by the witness, `§PQK-LIMIT`):** a key period already granted classic stays exposed to anyone who copied it; only periods after a `pqRotate` (or a revoke rotation, which is now hybrid for upgraded devices) are protected.

---
## OPEN ITEMS and owner decisions pending (in full)
**Owner decisions pending (none actioned):**
- **F2b lane tags (§30):** scalability versus a pseudonymous per-recipient volume. A coarse tag per class (HMAC of the lane key) lets a device list only its own lane. The carrier would then see how many objects sit under each tag (one pseudonymous group per recipient box and its message count; no identity, no kid). It does not remove the O(N) heads list. Alternative if that leak is unacceptable: an encrypted index object per writer (more writes, no group sizes visible).
- **Legacy hardening (§18):** change the passwords of `system`, `superusr`, `gardenad`, `gardenusr` (and the web-service user's if default) and set `USER_PASSWORD_HASH=Y`; set `USER_LOCKING_MAX_LOGIN_ATTEMPT` and a password age; bind Jetty and Hazelcast to loopback or switch the host firewall on; publish Postgres on loopback or turn SSL on; keep the §17 role grants. None applied: they change the live pilot, and the parallel run `scripts/bridge/run_all.sh` logs in to legacy over web services, so a password change breaks the oracle until the runner config is updated. Owner's call.
- **`internal/OCI_SETUP.md` (§11):** make it private or redact it. History keeps the old content; rewriting history is not done without the owner's word. Also: ignore `odoo_export/` (untracked, 3 CSVs, not inspected, could be committed by an accidental `git add`).
- **Report C1-C4 upstream (§19)** to the iDempiere security contact (not public yet; never as a public issue). Suggested fixes: one-time expiring link before any reset; server-side attempt counting; HMAC verify code with expiry; column encryption for credential columns.
- **D-2 threshold sharing across carriers (§21):** only if the owner wants a one-carrier-compromise defence.
- **W-SEC-6 planted-flaw benchmark (§12):** only if the owner wants tool comparison.
- **Read-only "quantum exposure check" of a legacy ERP (§31 idea 1):** only if the owner wants it.
- **Twin parity (§19, W-SEC-3):** whether the twin has any reset, verify-code or security-question path is NOT checked. If it reproduces C1-C3 it carries the same exposure; otherwise a divergence only if the owner wants legacy behaviour.
- **Film (FILM_RELAY_SECURITY):** owner answers on the chapter-4 exception and on the real-GitHub re-captures.

**Open work (stated, nothing here is claimed solved):**
- KEMKEY; hybrid signatures; data already granted classically is protected only after the next rotation; the vendored ML-KEM lib is not independently audited (§32).
- W-SEC-8 Pack In: (a) a pack carrying `DELETE FROM <ledger table>` changes rows through the twin's path (expected true = parity with legacy `SQLStatementElementHandler`, so not patched away); (b) the Pack In screen lists the SQL and other executable rows BEFORE it applies (unknown, read `erp/processes/PackIn.js`, `plugin_overlay.js packInClient`); (c) the twin's role gate for window 50005 equals legacy's three roles. Also: process `PackIn` (50008) is granted to `GardenWorld User`; reach without the window is NOT measured.
- W-SEC-12 on a scratch DB (a reset on name+email changes the password with no confirmation; 20 resets over 20 sessions all accepted; the `§SEC_VERIFYCODE` code is accepted by `setEMailVerifyCode`). INCONCLUSIVE if the login link is off or the scratch DB is absent. Then W-SEC-11 (re-run the §18 checks as a script; default-credential and exposure rows must read clean).
- Fuzz denominator: 14 DROP files (§17: ad_attachment, bim_orders_overlay, erp_persist_ui, erp_picker, ledger_file, pipo_packin, plugins/einvoice_my.mjs, sap_agent agent + open_reader, sheet_addin file_it + history, team_sync, till, xlsx.mini.min.js); only the e-invoice reader is done. `witness_xml_drop` crashes headless (INCONCLUSIVE).
- W-SEC-10 dependency and deploy table (every external script/stylesheet with its pin; every upload path with its guard): not started. W-SEC-9 residuals (§20): T5 replay, T6 rollback detection, T7 reorder unverified; T2 metadata closed only on the opaque path.
- Relay (§23, §26, §29, §30): a cadence number (calls per device-hour) incl. rollover polling; head-rewrite pattern; timing and volume leak; secondary-limit behaviour at high commit rates; large-history cold start; a rollover note is signed by any non-revoked roster device (a malicious CURRENT member could poison a recipient); rollover is not wired into `comm_phone.html`.
- Not yet verified in source (§2): who may write `AD_Rule`/`AD_Table_ScriptValidator` by default; Java class-name loading from `AD_Process.Classname`/`AD_Column.Callout`; workflow classes; `AD_Val_Rule`/`AD_InfoWindow`/`AD_ReportView` SQL; OSGi plugin path; `Core.getCompiledScript` cache. §18 source LEADS (XXE candidates incl. `OFXBankStatementHandler.java:188`, deserialization, OS commands) are unverified. History search for OCID / `PGPASSWORD` patterns (§11 searched HEAD only; blobs over 5 MB skipped).
- UAT (§10): `verify` proves the report matches the log, not that the log is genuine; a signed attestation would close it.

**Owner decisions already taken (keep):**
- 2026-11-22: asked whether ARTEX helps beyond code security, into business logic (§1); the LAN scenario was hypothetical, intent = a tester that runs against BOTH twin and legacy, maybe offered to the community / as consultancy (§8, §9); "yes" to the secrets scan (§11).
- 2026-12-02: "yes" to pentesting our own framework (§13); asked "does legacy have holes?" (§18); "not concerned about vanilla settings ... more concerned about code level where email processing or such retrieval of password" (§19); "reduce the relay to only chunks that won't make sense ... anyone who has most data is not a server but own local first", then "ok proceed" (§20, §21).
- 2026-12-02: "yes" to designing the lane-key hand-over; accepted option B (lane key from the epoch key, one front-door secret J) and the longer invite `space.J` on one condition: **"as long it is hassle free and transparent to usage"** (§24, §25). "Agree" to measuring on real GitHub first (§26); "Agree proceed" to wiring the phone page (§27); **"U got admin"** = merge own verified PRs after reading witness logs and CI (§28); "Proceed" to the rotation drill (§29); "Yes" to F1 and F2 (§30).
- 2026-12-04: shared an outside post-quantum analysis, "yes and do it" (§31). Asked "can we offer ERP systems now to urgently migrate to ours as a safe haven?". Answer: not yet; the urgency is narrow (secrets that must last 10+ years; NIST deprecates RSA/ECC by 2030, disallows by 2035); the moat is the low-risk move (twin + parallel run), quantum is a reason not the product.

---
## Do-not list (§7, full)
- Do not install or run ARTEX or its forks/images. Do not pull `tomicdd/artex` or `congdonglinux/artex`.
- Do not point any scanner at hosts the owner does not control; no scope enforcement lives in the tool, use network controls.
- Do not write invariants from memory; do not claim an iDempiere "backdoor" as established history.
- No LFS / binary DB commits; DB fixes ship as migration/patch + loader (`CLAUDE.md`).

## Lane rules
- Defensive only, on our own repos and sandboxes. No real third-party or LHDN system is called. No third-party target of any kind. The lane ships no exploit generation.
- No paid model call. The hostile corpus is generated, never copied from a real person's file. The LLM may propose; the witnesses decide.
- Every witness must be able to say NO-OP, VACUOUS, WRONG; an empty population prints INCONCLUSIVE, never PASS. Name the issue each test proves or disproves; give each a mutant that must flip it.
- Findings go in this file as dated sections (full text to the archive when compacted). Offer source plus reproducible build, never a prebuilt image.
- **Shipped-module checklist (§28):** before pushing an edit of a shipped bim-ootb module run `node scripts/bump.js <file> --write` and `node scripts/gen_manifest.js --check` (needs `espree` at `<repo>/node_modules`; symlink the shared checkout's). `gh pr edit --base` fails here; use `gh api -X PATCH repos/<o>/<r>/pulls/<n> -f base=main`.

## Limits on what may be CLAIMED
- **No "quantum-safe" or "safe haven" line** until the signature slice is witnessed too (KEMKEY is, §33) (§31 positioning rule: **build -> witness -> say**). What §32 allows: a KEY GRANT written by an upgraded device to an upgraded device stays closed to someone who copies the carrier today and later breaks P-256 (W-PQ PQ2). NOT covered: devices enrolled before #3684 (classic until KEMKEY), signatures (ECDSA), data already granted classically (protected only after the next epoch rotation), and the lib is not independently audited.
- **"Scalability" may NOT be printed** (§30, film sub-line). Allowed: the STEADY visit stays flat as stations grow; a first visit and a cold start grow linearly (442 reads and 7.2 MB at 100 stations). A figure for N = 1,000 (about 4,400 reads) is an extrapolation, not measured. The film cover keeps the interim line until F2b is built and re-measured, or the owner chooses the narrower true statement.
- The §18 critical chain is reasoned, NOT exercised (no login attempted). The §17 2Pack finding and every `SRC` row are unwitnessed leads. No published iDempiere backdoor via rules/callouts was found; do not state one as history. The ARTEX backdoor facts and the outside post-quantum figures ("PostShor", "NSEA 92 %", "Nexus\Crypto") are unverified; do not cite them.
- A removed member keeps what it already read; rotation cannot recall delivered data (§20 T9, §29). Device compromise is inherent to local-first (T10). The §30 steady-state "5 reads" is witnessed only for that scripted day.
- Market and prior art for the §9 offer are not searched; claim only what a §4 witness proves.

---
## NEXT (in order)
1. ~~KEMKEY~~ DONE (§33, #3689). Left for later: an admin button for `pqRotate` comes with F4 (the opaque relay needs the rollover note first).
2. **Hybrid ML-DSA signatures**, books first (period-close snapshots must stay provable for years). Only then reconsider the positioning claim.
3. **F2b lane tags:** get the owner decision (see Pending), then build and re-measure; until then the film keeps the interim line.
4. **F3 fuzz** the parsers a hostile carrier or member reaches: `team_sync.js`, bundle reading, join and rollover bodies; then the 14 DROP files (pipo_packin first, then ledger_file, file_it, xlsx.mini.min.js, sap_agent).
5. **F4 wire `publishRollover`/`pollRollover`** into `comm_phone.html` with a remove-member screen (admin calls `publishRollover` after the rotating visit; every visit calls `pollRollover` before its sync); then the cadence number.
6. **W-SEC-8** Pack In reach, pre-install report and role gate; check the `GardenWorld User` PackIn grant.
7. **W-SEC-12** reset flaws on a scratch DB; then decide on the upstream report; then W-SEC-11.
8. **Owner decisions** on the legacy hardening (§18) and on `internal/OCI_SETUP.md` / `odoo_export/` (§11).
9. **Film:** owner answers (chapter-4 exception, real-GitHub re-captures); guide section in `docs/TeamsOverlayGuide.md`, deployed via `scripts/safe_gh_deploy.sh` only; prior-art search (cite only what is read); then build from `scripts/film_cli_in_action/`.
10. **W-SEC-10** dependency and deploy table; verify T5/T6/T7 of the relay model (§20).
11. Pre-existing: **`witness_team_so` Seatbelt click timeout** (`#team-seatbelt-panel` intercepts the click; same on `origin/main`, not caused by #3684; log `pq_team_so_browser_origin_main.log`).
12. Only if the owner wants: W-SEC-6 benchmark, D-2, the quantum exposure check, a history search for OCID / `PGPASSWORD`, W-SEC-5 invariants (§5), W-SEC-3 twin parity.

## Changelog
- 2026-11-22 — created from the ARTEX / ADempiere discussion; §2 verified in source; §6-§12 tooling decision, secrets scan, learning points.
- 2026-12-02 — §13-§30: own-framework pentest spec; reader fuzz (4 crashes fixed #3592); legacy sweep and reset audit (§18, §19); relay threat model, opaque pipe, join lane, real-GitHub measurement, phone page, rotation deadlock fix, F1/F2 (#3596 #3597 #3603 #3613 #3614 #3618).
- 2026-12-04 — §31 spec and §32 result: post-quantum hybrid key grants (#3684), W-PQ PASS 9/9, 2 mutants.
- 2026-12-04 — compacted; full history in prompts/archive/ERPSecurity_full_2026-12-04.md.
- 2026-12-04 — §33 KEMKEY spec + result (#3689): W-PQ-KEMKEY PASS 6/6, 2 mutants; two defects found and fixed before merge; FILM_QUANTUM_HARVEST.md plan written.
