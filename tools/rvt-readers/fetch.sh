#!/bin/bash
# ⚠ DO NOT REMOVE — the .rvt / .nwc readers' SOURCE, fetched at the commits our code is pinned to (prompts/RVT_LANE.md §RVT-READERS-SOURCE).
# Read README-RVT.md next to this file first. The source lands in tools/rvt-readers/src/ (gitignored: we do not fork, we pin).
# usage: bash tools/rvt-readers/fetch.sh [rvt-rs|RvtIO|NwcIO ...]     (default: all three). Read the § lines; the exit code is not evidence.
# A local mirror is used if present (RVT_READERS_MIRROR=<dir holding rvt-rs/ RvtIO/ NwcIO/>), else GitHub.
set -u
HERE=$(cd "$(dirname "$0")" && pwd); SRC=$HERE/src; mkdir -p "$SRC"
MIRROR=${RVT_READERS_MIRROR:-$HOME/.cache/rvt_bridge/src}
# plain functions, no associative arrays: macOS ships bash 3.2, which has none (the v0.4.0 release build stopped there)
url_of() { case "$1" in rvt-rs) echo https://github.com/DrunkOnJava/rvt-rs.git;; RvtIO) echo https://github.com/mahach666/RvtIO.git;; NwcIO) echo https://github.com/IOExtend/NwcIO.git;; esac; }
pin_of() { case "$1" in rvt-rs) echo 1778255ea91bceffb3405e862195b1f26b11435e;; RvtIO) echo 6494e1514f85109bcccd5bd1e25cc54e75284790;; NwcIO) echo 421d248c1b3a3079d2a93604f07df0b0c8ee5155;; esac; }
lic_of() { case "$1" in rvt-rs) echo Apache-2.0;; RvtIO|NwcIO) echo MIT;; esac; }
ok=0; bad=0
for n in ${@:-rvt-rs RvtIO NwcIO}; do
  URL=$(url_of "$n"); PIN=$(pin_of "$n"); LIC=$(lic_of "$n")
  [ -n "$URL" ] || { echo "§RVT_READERS_FETCH name=$n FAIL unknown (known: rvt-rs RvtIO NwcIO)"; bad=$((bad+1)); continue; }
  d=$SRC/$n; from=$URL
  if [ ! -d "$d/.git" ]; then
    if [ -d "$MIRROR/$n/.git" ]; then from="mirror"; git clone -q --no-checkout "$MIRROR/$n" "$d" && git -C "$d" remote set-url origin "$URL"
    else git clone -q --no-checkout "$URL" "$d"; fi
  fi
  git -C "$d" cat-file -e "$PIN^{commit}" 2>/dev/null || git -C "$d" fetch -q origin "$PIN" 2>/dev/null
  git -C "$d" -c advice.detachedHead=false checkout -q "$PIN" 2>/dev/null
  head=$(git -C "$d" rev-parse HEAD 2>/dev/null); lic=$(head -c 400 "$d/LICENSE" 2>/dev/null | tr -s ' \n' ' ' | cut -c1-40)
  if [ "$head" = "$PIN" ] && [ -f "$d/LICENSE" ]; then ok=$((ok+1)); v=PASS; else bad=$((bad+1)); v=FAIL; fi
  echo "§RVT_READERS_FETCH name=$n from=$from pin=${PIN:0:12} head=${head:0:12} licence=$LIC license_file=\"$lic\" size=$(du -sh "$d" 2>/dev/null | cut -f1) verdict=$v"
done
echo "§RVT_READERS_FETCH_VERDICT $([ $bad = 0 ] && [ $ok -gt 0 ] && echo PASS || echo FAIL) ok=$ok bad=$bad dir=tools/rvt-readers/src"
