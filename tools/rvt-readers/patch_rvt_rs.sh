#!/bin/bash
# ⚠ DO NOT REMOVE — makes tools/rvt-readers/src/rvt-rs-patched = the pinned rvt-rs (1778255ea91b) + patches/rvt-rs-*.patch, in order:
#   0005 upstream's own saved-mesh recovery turned on, with a railing stop; 0006 a beam's curved saved shape; 0009 a Level whose last slot reads -3;
#   0012 a ruled face's edge that names one face; 0014 a later faceted mesh with one normal a point; 0017 a shared edge that agrees at 0.3 mm, kept
#   where the mesh closes; 0019 a cylinder face with no rows along its axis but its outline's own points; 0021 a face with an opening whose area is
#   split; 0022 a beam's box cut back at its column gives way to the beam's saved shape;
#   0023 the browser build's limit on one saved shape is the native one; 0024 a material name that is there twice takes the model's own; 0025 a large
#   Hermite face is cut into its own cells and a band along its outline; 0026 a ruled face that runs to a point, whatever the curve opposite;
#   0027 two cut lines a rounding apart are one; 0028 a B-spline body whose areas balance is whole; 0029 an imported drawing (a site's roads);
#   0030 a generic body with no material in Revit's default grey; 0031 a part with no colour takes its holder's category material (a glazed roof's
#   mullions, a stair's parts); 0032 an edge's middle point looked for along the face's other parameter; 0033 a plain one-layer wall from its saved shape.
# (0001 GFlipControl is upstream since ac16c88a, rvt-rs #2379; 0002 the graph-value limit and 0003 unscaled instances + GText since c696cd4d, rvt-rs #2410:
# none is carried any more. prompts/RVT_LANE.md §RVT-PIN-AC16C88, §RVT-PIN-C696CD4. 0004, 0007, 0008 (and 0010, 0011, never on main) since ba1790f9: upstream's own work covers them; 0013, 0015, 0016, 0018 since 1778255e, the same. README-RVT.md "Dropped, with thanks".)
# Every build that compiles rvt-rs uses THIS directory: the local instrument (tools/rvt-vault/Cargo.toml [patch]) and the tab's wasm
# (tools/rvt-readers/build_wasm.sh). Spec: prompts/RVT_LANE.md §RVT-FLIP-SHIP, §RVT-PIN-CAEB7008E; prompts/RVT_LANE_LOG.md §RVT-PIN-1778255E. Read the § line; the exit code is not evidence.
# usage: bash tools/rvt-readers/patch_rvt_rs.sh      (runs fetch.sh rvt-rs first; idempotent; src/ is gitignored)
set -u
HERE=$(cd "$(dirname "$0")" && pwd); SRC=$HERE/src; PIN=1778255ea91bceffb3405e862195b1f26b11435e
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
