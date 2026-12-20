#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — W-MAIN-WATCH (bim-ootb issue: "nobody watches main"). READ THE §MAIN_WATCH LINES; the exit code alone is not evidence.
# THE ISSUE IT PROVES OR DISPROVES: "the shared base is red and nobody was told". A red run on a feature branch is its own session's to read;
# a red run on the default branch, or a failed deploy, is everybody's. This asks GitHub for the LATEST finished run of each watched workflow
# on the watched branch and exits 1 when one of them failed. It also says (a warning, never a failure) when the branch's head commit has no
# run at all: a merge made by the CI bot starts no workflow (deploy-pages.yml's own note), so the head can be un-checked and un-deployed.
# Read-only: it lists runs, it starts and changes nothing. Usage: main_watch.sh <owner/repo> <branch> <workflow name> [<workflow name> …]
set -u
repo="$1"; branch="$2"; shift 2; bad=0; judged=0
head_sha=$(gh api "repos/$repo/commits/$branch" -q .sha 2>/dev/null || true)
[ -n "$head_sha" ] || { echo "§MAIN_WATCH repo=$repo branch=$branch verdict=INCONCLUSIVE (the branch head could not be read)"; exit 2; }
for wf in "$@"; do
  row=$(gh run list -R "$repo" --branch "$branch" --workflow "$wf" --status completed --limit 1 --json conclusion,headSha,url,createdAt -q '.[0] | "\(.conclusion) \(.headSha) \(.createdAt) \(.url)"' 2>/dev/null || true)
  if [ -z "$row" ] || [ "$row" = "null null null null" ]; then echo "§MAIN_WATCH repo=$repo branch=$branch workflow=\"$wf\" last=NONE (no finished run found: not judged)"; continue; fi
  set -- $row "$@"; concl="$1"; sha="$2"; at="$3"; url="$4"; shift 4
  judged=$((judged+1)); on_head=N; [ "$sha" = "$head_sha" ] && on_head=Y
  echo "§MAIN_WATCH repo=$repo branch=$branch workflow=\"$wf\" last=$concl at=$at commit=${sha:0:9} on_head=$on_head $url"
  case "$concl" in success|skipped|neutral) ;; cancelled) echo "::warning title=$repo $branch::\"$wf\" was cancelled on ${sha:0:9}" ;; *) bad=$((bad+1)); echo "::error title=$repo $branch is RED::\"$wf\" ended $concl on ${sha:0:9}: $url" ;; esac
  [ "$on_head" = Y ] || echo "::warning title=$repo $branch head has no \"$wf\" run::head ${head_sha:0:9} was merged without starting it (a bot merge); the last run is on ${sha:0:9}"
done
if [ "$judged" -eq 0 ]; then echo "§MAIN_WATCH_VERDICT repo=$repo branch=$branch judged=0 verdict=INCONCLUSIVE"; exit 2; fi
if [ "$bad" -gt 0 ]; then echo "§MAIN_WATCH_VERDICT repo=$repo branch=$branch judged=$judged red=$bad verdict=FAIL"; exit 1; fi
echo "§MAIN_WATCH_VERDICT repo=$repo branch=$branch judged=$judged red=0 verdict=PASS"
