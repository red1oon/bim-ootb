#!/bin/bash
# ⚠ DO NOT REMOVE — makes tools/rvt-readers/src/rvt-rs-patched = the pinned rvt-rs (4980cbefe7a3) + patches/rvt-rs-*.patch (0001 GFlipControl, 0002 graph-value budget, 0003 unscaled instances + GText), in order.
# Every build that compiles rvt-rs uses THIS directory: the local instrument (tools/rvt-vault/Cargo.toml [patch]) and the tab's wasm
# (tools/rvt-readers/build_wasm.sh). Spec: prompts/RVT_LANE.md §RVT-FLIP-SHIP. Read the § line; the exit code is not evidence.
# usage: bash tools/rvt-readers/patch_rvt_rs.sh      (runs fetch.sh rvt-rs first; idempotent; src/ is gitignored)
set -u
HERE=$(cd "$(dirname "$0")" && pwd); SRC=$HERE/src; PIN=4980cbefe7a3bc7ed8bae4dd03c7e6aef3cf3a99
bash "$HERE/fetch.sh" rvt-rs | tail -2
D=$SRC/rvt-rs-patched
if [ ! -d "$D/.git" ]; then git clone -q --no-checkout "$SRC/rvt-rs" "$D" || { echo "§RVT_PATCH FAIL clone"; exit 1; }; fi
git -C "$D" -c advice.detachedHead=false checkout -q -f "$PIN" || { echo "§RVT_PATCH FAIL checkout"; exit 1; }
git -C "$D" clean -fdq -e target
n=0
for p in "$HERE"/patches/rvt-rs-*.patch; do
  git -C "$D" apply --check "$p" && git -C "$D" apply "$p" || { echo "§RVT_PATCH FAIL apply $(basename "$p")"; exit 1; }
  n=$((n+1))
done
head=$(git -C "$D" rev-parse HEAD); stat=$(git -C "$D" diff --shortstat)
echo "§RVT_PATCH dir=tools/rvt-readers/src/rvt-rs-patched pin=${head:0:12} patches=$n diff=\"$stat\" verdict=$([ "$head" = "$PIN" ] && [ "$n" -ge 1 ] && echo PASS || echo FAIL)"
