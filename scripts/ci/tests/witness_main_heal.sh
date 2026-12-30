#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — W-MAIN-HEAL witness (bim-ootb #4222; bim-compiler prompts/JASAD_ROADMAP.md K1). READ THE LOG; exit 0 alone is not a pass: the §MAIN_HEAL_W line must say verdict=PASS.
# THE ISSUE IT PROVES OR DISPROVES: "a merge by the CI bot starts no CI and no deploy on main, and nothing heals it". Does scripts/ci/main_heal.sh dispatch a workflow
# exactly when the head has NO run of it in ANY state and is older than 10 minutes, and never otherwise?
# Read-only against GitHub: the script under test is ALWAYS run with MAIN_HEAL_DRY=1. The independent side is written apart from the script: the Actions API
# (`actions/workflows/<f>/runs?head_sha=`), where the script asks `gh run list --commit`.
# PROVES: scripts/ci/main_heal.sh
# Usage: bash scripts/ci/tests/witness_main_heal.sh        (needs `gh` logged in; about 20 s)
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; SCRIPT="$HERE/../main_heal.sh"; R=red1oon/bim-ootb
export MAIN_HEAL_DRY=1
cases=0; bad=0; wd=0; hr=0; tf=0; red_ok=0; red_n=0; notjudged=""
fail() { bad=$((bad+1)); echo "  FAIL $*"; }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

# ---- independent side (the Actions API, not `gh run list`) -------------------------------------------------------------
api_count() { gh api "repos/$R/actions/workflows/$2/runs?head_sha=$1&per_page=1" -q .total_count 2>/dev/null; }
age_of() { local d; d=$(gh api "repos/$R/commits/$1" -q .commit.committer.date 2>/dev/null) || return 1; echo $(( ( $(date +%s) - $(date -d "$d" +%s) ) / 60 )); }
expect_for() {   # <sha> <wf> -> "has_run" | "too_fresh" | "WOULD_DISPATCH"
  local n a; n=$(api_count "$1" "$2"); a=$(age_of "$1"); [ -n "$n" ] && [ -n "$a" ] || { echo UNREADABLE; return; }
  if [ "$n" -gt 0 ]; then echo has_run; elif [ "$a" -lt 10 ]; then echo too_fresh; else echo WOULD_DISPATCH; fi
}
# ---- one judged case: run the script on <sha>, compare each workflow's action with the independent expectation ----------
judge() {   # <label> <sha> <wf…>
  local label="$1" sha="$2"; shift 2; local out="$tmp/out.$cases.$RANDOM"
  # the head of main is judged THROUGH THE BRANCH NAME (no override), the other commits through the dry-run-only MAIN_HEAL_SHA override
  if [ "$label" = head-of-main ]; then bash "$SCRIPT" "$R" main "$@" > "$out" 2>&1; else MAIN_HEAL_SHA="$sha" bash "$SCRIPT" "$R" main "$@" > "$out" 2>&1; fi; local rc=$?
  for wf in "$@"; do
    cases=$((cases+1)); local want line got; want=$(expect_for "$sha" "$wf"); line=$(grep -F "workflow=$wf " "$out" | head -1)
    case "$line" in *action=WOULD_DISPATCH*) got=WOULD_DISPATCH ;; *reason=has_run*) got=has_run ;; *reason=too_fresh*) got=too_fresh ;; *) got=OTHER ;; esac
    echo "  $label ${sha:0:9} $wf: independent=$want script=$got"
    if [ "$want" = UNREADABLE ] || [ "$got" != "$want" ]; then fail "$label $wf: independent=$want script=$got :: $line"; continue; fi
    case "$got" in WOULD_DISPATCH) wd=$((wd+1)) ;; has_run) hr=$((hr+1)) ;; too_fresh) tf=$((tf+1)) ;; esac
  done
  grep -q '^§MAIN_HEAL_VERDICT .* verdict=PASS' "$out" && [ "$rc" -eq 0 ] || fail "$label: script verdict line not PASS (rc=$rc): $(tail -1 "$out")"
  cat "$out" | sed 's/^/    /'
}

echo "== (a) the head of main today"
head=$(gh api "repos/$R/commits/main" -q .sha 2>/dev/null)
[ -n "$head" ] || { echo "§MAIN_HEAL_W cases=0 verdict=INCONCLUSIVE (gh could not read the head of main)"; exit 2; }
judge head-of-main "$head" ci.yml deploy-pages.yml
echo "== (a2) an older main commit that HAS runs (so has_run is told apart from too_fresh: it is old)"
withrun=$(gh api "repos/$R/actions/workflows/ci.yml/runs?branch=main&status=completed&per_page=1" -q '.workflow_runs[0].head_sha' 2>/dev/null)
[ -n "$withrun" ] && judge commit-with-run "$withrun" ci.yml || { notjudged="$notjudged commit-with-run"; echo "  NOT-JUDGED (no completed ci.yml run on main found)"; }
echo "== (b) a main commit with NO run of the workflow (a bot merge): 259146a28 first, else the first one found"
nr=""
for c in 259146a28 $(gh api "repos/$R/commits?sha=main&per_page=40" -q '.[].sha' 2>/dev/null); do
  full=$(gh api "repos/$R/commits/$c" -q .sha 2>/dev/null) || continue
  n=$(api_count "$full" ci.yml); a=$(age_of "$full"); [ "${n:-1}" = 0 ] && [ "${a:-0}" -ge 10 ] && { nr="$full"; break; }
done
if [ -n "$nr" ]; then judge commit-without-run "$nr" ci.yml deploy-pages.yml; else notjudged="$notjudged commit-without-run"; echo "  NOT-JUDGED (no old main commit without a ci.yml run found)"; fi

echo "== (c) a run that is IN PROGRESS (or queued) counts as a run"
# real: any run in progress / queued on a commit of main that is older than 10 minutes, so that too_fresh cannot hide the case
real_ip=""
for st in in_progress queued; do
  s=$(gh api "repos/$R/actions/runs?status=$st&per_page=30" -q '.workflow_runs[] | select(.head_branch=="main" and (.path|test("ci.yml$|deploy-pages.yml$"))) | "\(.head_sha) \(.path|split("/")|last)"' 2>/dev/null | head -1)
  [ -n "$s" ] && real_ip="$s" && break
done
if [ -n "$real_ip" ]; then set -- $real_ip; a=$(age_of "$1"); if [ "${a:-0}" -ge 10 ]; then judge in-progress-real "$1" "$2"; else notjudged="$notjudged real-in-progress(too fresh to tell apart)"; echo "  real in-progress run found but its commit is only ${a}m old: NOT-JUDGED"; fi
else notjudged="$notjudged real-in-progress(none exists now)"; echo "  no run is in progress or queued on main right now: real case NOT-JUDGED"; fi
# synthetic: a fake `gh` that answers only the two calls the script makes, from a fixture. It is a judgement of the script's logic, not of GitHub.
mkdir -p "$tmp/bin"; cat > "$tmp/bin/gh" <<'SHIM'
#!/usr/bin/env bash
# fake gh: `gh api repos/*/commits/*` -> "<sha> <date>" · `gh run list … --commit … [--status S] … -q length` -> number of fixture statuses (filtered by --status)
if [ "$1" = api ]; then echo "deadbeef0000000000000000000000000000dead $(date -u -d "-${FAKE_AGE_MIN} minutes" +%Y-%m-%dT%H:%M:%SZ)"; exit 0; fi
if [ "$1" = run ] && [ "$2" = list ]; then
  want=""; for ((i=1;i<=$#;i++)); do [ "${!i}" = --status ] && j=$((i+1)) && want="${!j}"; done
  n=0; while read -r st; do [ -z "$st" ] && continue; if [ -z "$want" ] || [ "$want" = "$st" ]; then n=$((n+1)); fi; done < "$FAKE_STATUSES"; echo "$n"; exit 0
fi
echo "fake gh: unexpected call: $*" >&2; exit 9
SHIM
chmod +x "$tmp/bin/gh"
fake() {   # <label> <age_min> <expected action> <statuses…>  -> runs the script (real) and the mutant
  local label="$1" age="$2" want="$3"; shift 3; : > "$tmp/st"; for s in "$@"; do echo "$s" >> "$tmp/st"; done
  local out; out=$(PATH="$tmp/bin:$PATH" FAKE_AGE_MIN="$age" FAKE_STATUSES="$tmp/st" MAIN_HEAL_DRY=1 bash "$SCRIPT" "$R" main ci.yml 2>&1); cases=$((cases+1))
  local got=OTHER; case "$out" in *action=WOULD_DISPATCH*) got=WOULD_DISPATCH ;; *reason=has_run*) got=has_run ;; *reason=too_fresh*) got=too_fresh ;; esac
  echo "  synthetic $label (age ${age}m, runs: ${*:-none}): want=$want script=$got"
  [ "$got" = "$want" ] || { fail "synthetic $label: want=$want script=$got"; return; }
  case "$got" in WOULD_DISPATCH) wd=$((wd+1)) ;; has_run) hr=$((hr+1)) ;; too_fresh) tf=$((tf+1)) ;; esac
}
fake in-progress-only 100 has_run in_progress
fake queued-only 100 has_run queued
fake completed-only 100 has_run completed
fake no-run-old 100 WOULD_DISPATCH
fake no-run-fresh 3 too_fresh
# RED CONTROL: the same script with its run count restricted to completed runs (the bug this witness exists to catch) must dispatch OVER the in-progress run.
sed 's/--commit "\$head_sha" --json status/--commit "$head_sha" --status completed --json status/' "$SCRIPT" > "$tmp/mutant.sh"
if cmp -s "$SCRIPT" "$tmp/mutant.sh"; then echo "  RED CONTROL could not be built (the run-list line changed): INCONCLUSIVE"; notjudged="$notjudged red-control"
else
  red_n=$((red_n+1)); : > "$tmp/st"; echo in_progress > "$tmp/st"
  m=$(PATH="$tmp/bin:$PATH" FAKE_AGE_MIN=100 FAKE_STATUSES="$tmp/st" MAIN_HEAL_DRY=1 bash "$tmp/mutant.sh" "$R" main ci.yml 2>&1)
  case "$m" in *action=WOULD_DISPATCH*) red_ok=$((red_ok+1)); echo "  red control: a completed-only counter DISPATCHES over an in-progress run (caught); the real script said has_run" ;; *) fail "red control: the completed-only mutant did not dispatch, so the in-progress case proves nothing: $m" ;; esac
fi

echo "== (d) GitHub unreachable -> INCONCLUSIVE, exit 2"
o=$(GH_HOST=invalid.example GH_TOKEN=x bash "$SCRIPT" "$R" main ci.yml 2>&1); rc=$?; cases=$((cases+1)); echo "    $o"
if [ "$rc" -eq 2 ] && printf '%s' "$o" | grep -q 'verdict=INCONCLUSIVE'; then echo "  unreachable: exit=2 INCONCLUSIVE"; else fail "unreachable: exit=$rc, expected 2 + INCONCLUSIVE"; fi

# ---- verdict: PASS only when every case matched AND each action was actually seen (no vacuous pass) ------------------------
v=PASS; [ "$bad" -gt 0 ] && v=FAIL
if [ "$v" = PASS ] && { [ "$wd" -lt 1 ] || [ "$hr" -lt 1 ] || [ "$tf" -lt 1 ] || [ "$red_ok" -lt 1 ] || [ "$red_ok" -ne "$red_n" ]; }; then v=INCONCLUSIVE; fi
[ -n "$notjudged" ] && echo "  NOT-JUDGED:$notjudged"
echo "§MAIN_HEAL_W cases=$cases would_dispatch=$wd none_has_run=$hr none_too_fresh=$tf red=$red_ok/$red_n failed=$bad not_judged=\"${notjudged# }\" verdict=$v"
[ "$v" = PASS ] || exit 1
