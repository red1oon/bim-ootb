#!/bin/bash
# ⚠ DO NOT REMOVE — the .rvt / .nwc readers' SOURCE, fetched at the commits our code is pinned to (prompts/RVT_LANE.md §RVT-READERS-SOURCE).
# Read README-RVT.md next to this file first. The source lands in tools/rvt-readers/src/ (gitignored: we do not fork, we pin).
# usage: bash tools/rvt-readers/fetch.sh [rvt-rs|RvtIO|NwcIO ...]     (default: all three). Read the § lines; the exit code is not evidence.
# A local mirror is used if present (RVT_READERS_MIRROR=<dir holding rvt-rs/ RvtIO/ NwcIO/>), else GitHub.
set -u
HERE=$(cd "$(dirname "$0")" && pwd); SRC=$HERE/src; mkdir -p "$SRC"
MIRROR=${RVT_READERS_MIRROR:-$HOME/.cache/rvt_bridge/src}
declare -A URL=( [rvt-rs]=https://github.com/DrunkOnJava/rvt-rs.git [RvtIO]=https://github.com/mahach666/RvtIO.git [NwcIO]=https://github.com/IOExtend/NwcIO.git )
declare -A PIN=( [rvt-rs]=10a3c6ae0f30bf851806a6f31d58c70178d778b1 [RvtIO]=14db78c024f45a62e5e6e41e7cf9b592e586948d [NwcIO]=421d248c1b3a3079d2a93604f07df0b0c8ee5155 )
declare -A LIC=( [rvt-rs]=Apache-2.0 [RvtIO]=MIT [NwcIO]=MIT )
ok=0; bad=0
for n in ${@:-rvt-rs RvtIO NwcIO}; do
  [ -n "${URL[$n]:-}" ] || { echo "§RVT_READERS_FETCH name=$n FAIL unknown (known: rvt-rs RvtIO NwcIO)"; bad=$((bad+1)); continue; }
  d=$SRC/$n; from=${URL[$n]}
  if [ ! -d "$d/.git" ]; then
    if [ -d "$MIRROR/$n/.git" ]; then from="mirror"; git clone -q --no-checkout "$MIRROR/$n" "$d" && git -C "$d" remote set-url origin "${URL[$n]}"
    else git clone -q --no-checkout "${URL[$n]}" "$d"; fi
  fi
  git -C "$d" cat-file -e "${PIN[$n]}^{commit}" 2>/dev/null || git -C "$d" fetch -q origin "${PIN[$n]}" 2>/dev/null
  git -C "$d" -c advice.detachedHead=false checkout -q "${PIN[$n]}" 2>/dev/null
  head=$(git -C "$d" rev-parse HEAD 2>/dev/null); lic=$(head -c 400 "$d/LICENSE" 2>/dev/null | tr -s ' \n' ' ' | cut -c1-40)
  if [ "$head" = "${PIN[$n]}" ] && [ -f "$d/LICENSE" ]; then ok=$((ok+1)); v=PASS; else bad=$((bad+1)); v=FAIL; fi
  echo "§RVT_READERS_FETCH name=$n from=$from pin=${PIN[$n]:0:12} head=${head:0:12} licence=${LIC[$n]} license_file=\"$lic\" size=$(du -sh "$d" 2>/dev/null | cut -f1) verdict=$v"
done
echo "§RVT_READERS_FETCH_VERDICT $([ $bad = 0 ] && [ $ok -gt 0 ] && echo PASS || echo FAIL) ok=$ok bad=$bad dir=tools/rvt-readers/src"
