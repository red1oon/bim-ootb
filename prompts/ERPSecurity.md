<!-- COPY for reading in bim-ootb. Master copy: bim-compiler prompts/ERPSecurity.md (BIMCompiler @ 4f1d6b917, synced 2026-12-04). Edit the master, then re-sync this copy. Full history: bim-compiler prompts/archive/ERPSecurity_full_2026-12-04.md -->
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
| 34 | Hybrid seal on closed books (ECDSA + hash-based SLH-DSA) | SPEC + RESULT | W-PQ-SEAL PASS 6/6, 2 mutants; browser period-close 8/8 incl. the seal surviving a reload | (bim-ootb PR, see §34) | §34 below |
| 35 | Key grants to ML-KEM-1024 (highest level) | SPEC + RESULT | W-PQ PASS 11/11 (PQ7 mixed levels, PQ8 wrong size refused), 2 mutants; hybrid grant 3,574 B | (bim-ootb PR, see §35) | §35 below |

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

## §34 SPEC - the hybrid seal on closed books (2026-12-04; owner: "proceed with the signature slice"; written before code)
**This week's news, read (owner: "link to the big news today"):**
- Anthropic published four lattice papers on 2026-11-30. The repo is `github.com/anthropics/formal-math/tree/main/lattices`; per its README the results were "discovered by an internal research Claude model" and formalised in Lean 4. The Cryptography Incident Review Group's statement of the same day is `cirg.org/statements/1/`.
- **What it is:** a QUANTUM, quasi-polynomial-time algorithm for some module-lattice problems, the family behind ML-KEM and ML-DSA. It finds "no improvement in classical attacks". Against the real parameter sets it "requires vastly more computation than the best previously known attacks" (it is "galactic"). The open question, in CIRG's words: "whether such improvements will actually reduce the cost of breaking the NIST standards".
- **What CIRG advises:** keep migrating to post-quantum; "choose the highest security level each application can support"; "hybrids that combine schemes based on different mathematical foundations"; "agile systems so that individual schemes can be replaced quickly".
- **Reported, not read:** Tom's Hardware (2026-12-03) reports an NSA advisory of 2026-12-02 urging an immediate move to post-quantum. The nsa.gov page refused the fetch (403), so nothing in it may be quoted.
- **What it means for us:** our grants (§31) already combine two foundations, elliptic curve (ECDH) and lattice (ML-KEM), so a lattice break leaves today's ECDH strength. For signatures we therefore pick a HASH-BASED scheme, not the lattice ML-DSA: **SLH-DSA (FIPS 205), SHA2-256s**, the highest level. Its security rests only on the hash function, a third foundation, with no lattice and no curve. Moving the grants to ML-KEM-1024 (the highest level) is an owner decision, listed under Pending: about +400 B per grant, a new key format, agility already built (`kem_ct` and the key are typed by length).
**Issue, read in code (bim-ootb `origin/main`):**
- Every op of the books is signed with ECDSA P-256 by the edge key (`erp/erp_signer.js:14`), and the period close signs the new chain tip (`erp/erp_period_close.js:159`).
- A forger with a quantum computer could re-sign an edited history under ECDSA.
- **AND the period-close signature is never stored:** `closePeriod` returns `sig`, and `period_close_ui.js` only logs `signed=Y`. The closed books carry no seal at all today.
**Design:**
- **One hybrid seal per closed period, not per op.** The chain tip commits to every op of the period through the SHA-256 hash chain, so one seal covers the whole period. Daily ops keep their fast ECDSA. Message: `bim-erp-period-seal|v1|<period>|<tip>`, signed by BOTH the edge ECDSA key and an SLH-DSA-SHA2-256s key. The seal is valid only if BOTH verify (AND).
- **Library:** `common/lib/noble-slh-dsa.js` (vendored `@noble/post-quantum` 0.7.1, SLH-DSA SHA2 128s/192s/256s, same provenance header as §31; not independently audited).
- **Module `erp/erp_pq_seal.js`:** `ensureKey(store)`, `sealPeriod(db, closeResult, ecdsaSigner, key)` and `verifySeals(db, kernel, opts)`. Measured in Node 18: sign 6.3 s, verify 14 ms, signature 29,792 B, public key 64 B. In the browser it signs in a Web Worker, so the page does not freeze, with an inline fallback.
- **Stored in the books** (AS BUILT; the first design, a side table, was dropped, see RESULT): a control op `PERIOD_SEAL {period, sealed_tip, alg, ecdsa_pub, ecdsa_sig, slh_pub, slh_sig}` committed right after the `PERIOD_CLOSE` checkpoint. `foldBalances` skips it like the checkpoint. The seal is also offered as a download `period-<n>-seal.json` beside the existing archive.
- **Key pinning (AS BUILT):** the pin comes from OUTSIDE the books: the device's own SLH-DSA key in IndexedDB, or the `period-<n>-seal.json` file an auditor keeps. With no pin the verdict is `UNANCHORED`, never OK. The first design, which pinned "the first seal in the books", was dropped: a forger who rewrites the only seal would set its own pin. Key rotation signed by the old key is a later slice.
- **Host:** `period_close_ui.js` seals after `closePeriod` returns. Its page (`glassbowl.html`) loads the lib and the module, and `scripts/bump.js` handles the cache versions. No screen changes (twin rule: nothing the user sees differs).
**Witness W-PQ-SEAL (`erp/tests/witness_pq_seal.js`):**
- S1: a closed period gets a seal row in the books with both signatures valid.
- S2, the post-quantum forger: holding the ECDSA private key, it edits one closing balance, re-seals the chain and re-signs with ECDSA. The hybrid verifier REFUSES it (the SLH-DSA check fails). CONTROL: an ECDSA-only verifier ACCEPTS the same forgery, which shows the threat is real.
- S3: a forger with its OWN SLH-DSA key, re-sealing everything, is refused by the first-seal pin.
- S4: one changed op inside the period breaks the chain, so the seal no longer matches.
- S5: two closes give two seals under the same pinned key.
- Cost: `§PQSEAL_COST` sign/verify ms and bytes.
- Mutants: M1 the verifier ignores the SLH-DSA result -> S2 must FAIL; M2 the verifier takes the SLH-DSA key from the seal itself -> S3 must FAIL.
**RESULT (2026-12-04, logs `scripts/film_relay_security/logs_src/pq_witness_seal.log` and `pq_period_close_browser.log`, read):**
- **W-PQ-SEAL (`erp/tests/witness_pq_seal.js`): PASS judged=6, mutants 2/2.**
  - S1: one `PERIOD_SEAL` op, right after its checkpoint; both signatures verify.
  - S1b: the brought-forward balances are unchanged by the seal op.
  - **S2:** the forger holding the ECDSA key adds +1,000.00 to account 101, re-hashes and re-signs the chain. The hybrid verifier REFUSES it (`slh=false`); the ECDSA-only CONTROL ACCEPTS the same forgery.
  - S3: a forger re-sealing with its own SLH-DSA key is REFUSED by the pin, and is `UNANCHORED` with no pin.
  - S4: one op changed without re-sealing gives `chain-broken`, REFUSED.
  - S5: two closes, two seals, both OK.
  - Mutants: ignoring the SLH-DSA result is caught by S2; not checking the pin is caught by S3.
- **Browser (`erp/tests/poc_period_close_wire.js`, the real ERP glassbowl page, headless): `§INTEG-WIRE-RESULT PASS` 8/8, 0 page errors.**
  - W7: the seal is stored and verifies in the page under the device's key; signed in the Worker, 4,587 ms.
  - W8: the seal survives the reload.
  - **W8 failed first:** the sidecar is rebuilt from op rows, so a side table was lost on reload. That is why the seal is now an op.
- **Cost (`§PQSEAL_COST`):** signing 4.5-6.8 s (once per close), verifying 10-15 ms, SLH-DSA signature 29,792 B, public key 64 B, seal op about 60 KB. Each change was checked against the old behaviour: `witness_pclose_archive` 11 green, `witness_pclose_race` PASS.
- **Finding, fixed by this slice:** before it, the period-close signature was computed and discarded. Now the closed books carry the seal.
- **Limits:** a seal sealed into the live log is removed by the NEXT close's compaction like every pre-close op; it then lives in that close's downloaded archive file. Per-op signatures stay ECDSA. A forger who controls the device AND its key store can mint seals (device compromise, §20 T10).
**Out of scope (stated):** per-op signatures stay ECDSA. Release-bundle signing (`tools/sign_bundle.js`) and the relay envelopes are a later slice. The demo `PINNED_PUBKEY` in `erp_snapshot_sign.js` is untouched.

## §35 SPEC - key grants move to ML-KEM-1024 (2026-12-04; owner: "Go, as long as the film can be as I penned its title"; written before code)
- **Why:** CIRG (§34) advises "choose the highest security level each application can support". Our grants used ML-KEM-768. 1024 is the highest level and costs about +1,000 B per hybrid grant: public key 1,568 B, ciphertext 1,568 B, against 1,184 / 1,088 B at 768.
- **Design (agility):**
  - NEW devices get an ML-KEM-1024 key (`dev.kemAlg = 'ml-kem-1024'`). Devices that already hold a 768 key keep it: their grants stay hybrid, at the lower level, and `pqStatus` counts them.
  - The algorithm follows the key. The sender reads it from the recipient's key length; the recipient decapsulates with its own `kemAlg`. A ciphertext whose length does not match the recipient's algorithm is refused.
  - The roster accepts both key sizes and both ciphertext sizes, nothing else.
  - The 1024 KEK uses its own salt (`-pq2`), separate from the 768 one; the 768 formula is unchanged, so every existing grant still opens.
  - Same rules for the join lane and the rollover notes.
- **Library:** `common/lib/noble-ml-kem.js` rebuilt to export `ml_kem768` and `ml_kem1024` (same package, same provenance header).
- **Witness W-PQ-1024:** `witness_pq_keygrant.js` extended. PQ7: a 1024 device and a 768 device in one space both open their hybrid grants, and the harvest attacker opens neither. PQ8: a ciphertext of the wrong size for its recipient is refused by the roster. Plus every PQ1-PQ6 check re-run with 1024 devices, the KEMKEY witness, and the regressions.
- **Limit:** a device enrolled with a 768 key stays at 768 (upgrading an existing key in place is not built: KEMKEY is once per device).
**RESULT (2026-12-04, logs `scripts/film_relay_security/logs_src/pq_witness_keygrant_1024.log`, `pq_witness_kemkey_1024.log`, `pq_team_so_browser_1024.log`, read):**
- **W-PQ: PASS judged=11, mutants 2/2.** PQ1: 3 of 3 grants to KEM devices hybrid. PQ2: the harvest attacker tried 5 formulas per grant, including the 1024 one, and opened 0; the classic control opened. PQ7: a new device holds ML-KEM-1024 (ciphertext 2,092 base64 characters), an older device holds 768 (1,452); both read the ledger, and the attacker opened 0+0. PQ8: a wrong-size ciphertext is REFUSED by the roster (`bad-kem-ct`) and by the recipient's unwrap.
- **Cost:** hybrid grant 3,574 B at 1024 against 2,935 B at 768 and 1,470 B classic; encapsulate 1.16 ms, decapsulate 1.32 ms; a 2-epoch join response 4,520 B.
- **Regressions:** unchanged: W-PQ-KEMKEY 5/5, join 12, rotation 6, unwrap_memo 5, read_scope 41, opaque 17, cl3 16, team_keys 46 with the old engine, relay_metadata the same rows.
- **Real ERP page** (`witness_team_so`): `§PQ_GRANT mode=hybrid` for both grants with 1024 keys; the same 16 green; the same pre-existing Seatbelt click timeout.
- **Hardening:** a browser holding a cached 768-only `noble-ml-kem.js` falls back to a 768 key (logged `§PQ_KEM_LEVEL 768`), never a crash.
- **Limit found and stated (`§PQK-K5b-MEASURED`):** the engines merged earlier the same day (#3684, #3689) accept only 768-size ciphertexts, so they cannot read a space founded by a 1024 device (20 differing ops in the witness ledger). They were live for a few hours; pages must reload to the new version. The engine every device ran before 2026-12-04 still reads the new ledger with 0 differences (`§PQK-K5a`).

---
## OPEN ITEMS and owner decisions pending (in full)
- ~~(§34) Grants to ML-KEM-1024?~~ DECIDED 2026-12-04, owner "Go": §35.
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
- **No "quantum-safe" or "safe haven" line.** KEMKEY (§33) and the closed-books seal (§34) are witnessed; per-op signatures, release bundles and relay envelopes are still ECDSA, so the line stays banned. What §34 allows: a closed period's books carry a seal that a forger able to fake ECDSA cannot forge (W-PQ-SEAL S2) (§31 positioning rule: **build -> witness -> say**). What §32 allows: a KEY GRANT written by an upgraded device to an upgraded device stays closed to someone who copies the carrier today and later breaks P-256 (W-PQ PQ2). NOT covered: devices enrolled before #3684 (classic until KEMKEY), signatures (ECDSA), data already granted classically (protected only after the next epoch rotation), and the lib is not independently audited.
- **"Scalability" may NOT be printed** (§30, film sub-line). Allowed: the STEADY visit stays flat as stations grow; a first visit and a cold start grow linearly (442 reads and 7.2 MB at 100 stations). A figure for N = 1,000 (about 4,400 reads) is an extrapolation, not measured. The film cover keeps the interim line until F2b is built and re-measured, or the owner chooses the narrower true statement.
- The §18 critical chain is reasoned, NOT exercised (no login attempted). The §17 2Pack finding and every `SRC` row are unwitnessed leads. No published iDempiere backdoor via rules/callouts was found; do not state one as history. The ARTEX backdoor facts and the outside post-quantum figures ("PostShor", "NSEA 92 %", "Nexus\Crypto") are unverified; do not cite them.
- A removed member keeps what it already read; rotation cannot recall delivered data (§20 T9, §29). Device compromise is inherent to local-first (T10). The §30 steady-state "5 reads" is witnessed only for that scripted day.
- Market and prior art for the §9 offer are not searched; claim only what a §4 witness proves.

---
## NEXT (in order)
1. ~~KEMKEY~~ DONE (§33, #3689). Left for later: an admin button for `pqRotate` comes with F4 (the opaque relay needs the rollover note first).
2. ~~Hybrid seal on closed books~~ DONE (§34): ECDSA + hash-based SLH-DSA, chosen over ML-DSA after this week's lattice news. Next signature work: release bundles (`tools/sign_bundle.js`) and relay envelopes. Originally listed as hybrid ML-DSA signatures, books first (period-close snapshots must stay provable for years). Only then reconsider the positioning claim.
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
- 2026-12-04 — §34 spec: the hybrid seal on closed books (ECDSA + SLH-DSA-SHA2-256s), after reading this week's lattice papers and the CIRG statement; finding: the period-close signature is never stored today.
- 2026-12-04 — §34 RESULT: W-PQ-SEAL PASS 6/6 + 2 mutants; browser period-close 8/8 (seal survives reload); design corrected twice (op not table; pin from outside the books).
- 2026-12-04 — §35 RESULT: ML-KEM-1024 for new devices, 768 still read; W-PQ 11/11 + 2 mutants; the same-day #3684/#3689 engines must reload (measured, stated).
