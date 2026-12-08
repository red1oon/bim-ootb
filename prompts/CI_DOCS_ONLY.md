# ⚠ DO NOT REMOVE
**Scope:** skip the browser tests for changes that touch only documents. **Read the log after every run.**

## Spec (owner agreed 2026-12-08)
- Docs-only = EVERY changed path (old and new name of a rename) is under `reports/`, `prompts/`, `docs/`, or ends `.md`.
- App pages (`viewer/*.html`, `index.html`, ...) are code: judged by folder, never by `.html`.
- Docs-only: `e2e-tests` skips its heavy steps but still runs and passes (it is a required check, and it enables auto-merge). `fast-checks` always runs in full.
- Anything unsure (main branch, no files, 300+ files, compare call fails) = full tests.
- Log: `§CI_SCOPE files=N docs_only=true|false`. Test: `tests/test_ci_docs_only.sh`.

## Result 2026-12-08
Merged in #3823; its own run (code change) logged `§CI_SCOPE files=4 docs_only=false`. This note is the first documents-only change through the check.
