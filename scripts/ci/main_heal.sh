#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — W-MAIN-HEAL (bim-ootb issue #4222; bim-compiler prompts/JASAD_ROADMAP.md K1). READ THE §MAIN_HEAL LINES; the exit code alone is not evidence.
# THE ISSUE IT PROVES OR DISPROVES: "a merge made by the CI bot starts no CI and no deploy on main". ci.yml's last step merges with GITHUB_TOKEN, and
# events caused by that token start no workflow (deploy-pages.yml's own note), so main's head can sit un-checked and un-deployed until a person merges.
# A `workflow_dispatch` IS started by the built-in token, so: for each named workflow, if the branch's head commit has NO run of it in ANY state
# (queued, in progress, completed) and the commit is older than 10 minutes (a merge in flight may still be starting its own runs), dispatch it.
# It cannot loop: a dispatched run is a run on the head, so the next pass says has_run.
# Usage: main_heal.sh <owner/repo> <branch> <workflow file> [<workflow file> …]
#   MAIN_HEAL_DRY=1   start nothing: print action=WOULD_DISPATCH (the witness always sets it)
#   MAIN_HEAL_SHA=<sha>  judge that commit instead of the branch head; honoured ONLY with MAIN_HEAL_DRY=1 (a witness probe, never a real dispatch)
# Exit: 0 judged · 2 nothing could be judged (GitHub did not answer, or a dispatch failed): a warning on the run, the next pass tries again.
set -u
repo="$1"; branch="$2"; shift 2
FRESH_MIN=10; dry="${MAIN_HEAL_DRY:-0}"; judged=0; dispatched=0; unjudged=0
ref="$branch"; [ "$dry" = 1 ] && [ -n "${MAIN_HEAL_SHA:-}" ] && ref="$MAIN_HEAL_SHA"
row=$(gh api "repos/$repo/commits/$ref" -q '"\(.sha) \(.commit.committer.date)"' 2>/dev/null || true)
head_sha="${row%% *}"; at="${row#* }"
at_epoch=$(date -d "$at" +%s 2>/dev/null || true)
if [ -z "$head_sha" ] || [ "$head_sha" = "$row" ] || [ -z "$at_epoch" ]; then
  echo "§MAIN_HEAL_VERDICT repo=$repo branch=$branch judged=0 dispatched=0 verdict=INCONCLUSIVE (the head commit could not be read)"; exit 2
fi
age_min=$(( ( $(date +%s) - at_epoch ) / 60 ))
for wf in "$@"; do
  # ANY state counts: queued, in progress and completed runs all mean "this commit already has its run".
  n=$(gh run list -R "$repo" --workflow "$wf" --commit "$head_sha" --json status -q 'length' 2>/dev/null) || n=""
  case "$n" in ''|*[!0-9]*) echo "§MAIN_HEAL workflow=$wf head=${head_sha:0:9} age_min=$age_min action=NONE reason=not_judged (the run list could not be read)"; unjudged=$((unjudged+1)); continue ;; esac
  judged=$((judged+1))
  if [ "$n" -gt 0 ]; then echo "§MAIN_HEAL workflow=$wf head=${head_sha:0:9} age_min=$age_min action=NONE reason=has_run runs=$n"; continue; fi
  if [ "$age_min" -lt "$FRESH_MIN" ]; then echo "§MAIN_HEAL workflow=$wf head=${head_sha:0:9} age_min=$age_min action=NONE reason=too_fresh"; continue; fi
  if [ "$dry" = 1 ]; then echo "§MAIN_HEAL workflow=$wf head=${head_sha:0:9} age_min=$age_min action=WOULD_DISPATCH"; dispatched=$((dispatched+1)); continue; fi
  if gh workflow run "$wf" -R "$repo" --ref "$branch" >/dev/null 2>&1; then
    echo "§MAIN_HEAL workflow=$wf head=${head_sha:0:9} age_min=$age_min action=DISPATCHED"; dispatched=$((dispatched+1))
  else
    echo "§MAIN_HEAL workflow=$wf head=${head_sha:0:9} age_min=$age_min action=NONE reason=dispatch_failed"; unjudged=$((unjudged+1))
  fi
done
if [ "$judged" -eq 0 ] || [ "$unjudged" -gt 0 ]; then echo "§MAIN_HEAL_VERDICT repo=$repo branch=$branch judged=$judged dispatched=$dispatched verdict=INCONCLUSIVE ($unjudged workflow(s) not judged)"; exit 2; fi
echo "§MAIN_HEAL_VERDICT repo=$repo branch=$branch judged=$judged dispatched=$dispatched verdict=PASS"
