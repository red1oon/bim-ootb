#!/bin/bash
# ⚠ DO NOT REMOVE — makes tools/rvt-readers/src/rvt-rs-patched = the pinned rvt-rs (caf4e5292694) + patches/rvt-rs-*.patch (0005 upstream's own saved-mesh recovery turned on, with a railing stop; 0006 a beam's curved saved shape; 0007 upstream's own draft #2101, a spline profile; 0008 its closed-mesh rule; 0009 a Level whose last slot reads -3; 0011 two device categories: all §RVT-PIN-CAF4E529), in order.
# (0001 GFlipControl is upstream since ac16c88a, rvt-rs #2379; 0002 the graph-value limit and 0003 unscaled instances + GText since c696cd4d, rvt-rs #2410:
# none is carried any more. prompts/RVT_LANE.md §RVT-PIN-AC16C88, §RVT-PIN-C696CD4. 0004 door holes since caf4e529: upstream's own work covers it, §RVT-PIN-CAF4E529.)
# Every build that compiles rvt-rs uses THIS directory: the local instrument (tools/rvt-vault/Cargo.toml [patch]) and the tab's wasm
# (tools/rvt-readers/build_wasm.sh). Spec: prompts/RVT_LANE.md §RVT-FLIP-SHIP, §RVT-PIN-CAF4E529. Read the § line; the exit code is not evidence.
# usage: bash tools/rvt-readers/patch_rvt_rs.sh      (runs fetch.sh rvt-rs first; idempotent; src/ is gitignored)
set -u
HERE=$(cd "$(dirname "$0")" && pwd); SRC=$HERE/src; PIN=caf4e52926942926fe64767f7776b69ade3035e9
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
