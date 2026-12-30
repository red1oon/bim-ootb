#!/bin/bash
# ⚠ DO NOT REMOVE — rebuilds the tab's reader (viewer/lib/rvt-0.29.0/rvt_bg.wasm + rvt.js) from the pinned rvt-rs + our patch.
# Recipe = viewer/lib/rvt-0.29.0/README.md (cargo --locked -p rvt-wasm --target wasm32-unknown-unknown, then wasm-bindgen 0.2.118
# --target web --out-name rvt), but from tools/rvt-readers/src/rvt-rs-patched (patch_rvt_rs.sh). Spec: prompts/RVT_LANE.md §RVT-FLIP-SHIP.
# usage: bash tools/rvt-readers/build_wasm.sh [OUTDIR]     default OUTDIR = viewer/lib/rvt-0.29.0 (only rvt.js and rvt_bg.wasm are replaced)
# needs: Rust 1.88, `rustup target add wasm32-unknown-unknown`, `cargo install wasm-bindgen-cli --version 0.2.118 --locked`.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); OUT=${1:-$ROOT/viewer/lib/rvt-0.29.0}
bash "$HERE/patch_rvt_rs.sh" | tail -1 | grep -q 'verdict=PASS' || { echo "§RVT_WASM FAIL patch"; exit 1; }
D=$HERE/src/rvt-rs-patched
(cd "$D" && cargo build --release --locked -p rvt-wasm --target wasm32-unknown-unknown)
T=$(mktemp -d); wasm-bindgen --target web --out-name rvt --out-dir "$T" "$D/target/wasm32-unknown-unknown/release/rvt_wasm.wasm"
mkdir -p "$OUT"; cp "$T/rvt.js" "$T/rvt_bg.wasm" "$OUT/"
PSET=$(cat "$HERE"/patches/rvt-rs-*.patch | sha256sum | cut -c1-16)   # the patch set this wasm was built from (W-RVT-BLOCKS F2a checks it)
[ "$OUT" = "$ROOT/viewer/lib/rvt-0.29.0" ] && echo "$(sha256sum "$OUT/rvt_bg.wasm" | cut -d" " -f1)  rvt_bg.wasm patches=$PSET" > "$HERE/patches/rvt_bg.wasm.sha256"
# §RVT-OLD-INSTRUMENT: what the page compares a running instrument with (its hash, and the first release that holds this reader = the version in Cargo.toml now)
VER=$(sed -n 's/^version = "\(.*\)"/\1/p' "$ROOT/tools/rvt-vault/Cargo.toml" | head -1)
echo "{ \"patches\": \"$PSET\", \"instrument\": \"$VER\" }" > "$OUT/reader_build.json"
echo "§RVT_WASM out=$OUT patches=$PSET wasm_bytes=$(stat -c %s "$OUT/rvt_bg.wasm") wasm_sha256=$(sha256sum "$OUT/rvt_bg.wasm" | cut -c1-16) js_sha256=$(sha256sum "$OUT/rvt.js" | cut -c1-16)"
