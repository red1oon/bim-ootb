#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — W-NWD-R4. Runs the dump tool on one .nwd, ALWAYS inside the memory cap and the no-network wrapper (PASS only with zero sockets).
# usage: NWD_FILE=<x.nwd> OUT=<private dir> [NWCIO_SRC=..] [NWCIO_PIN=bf51cf9] [DUMP_BIN=..] bash run.sh
# Writes OUT/streams/*.bin (+ _catalog.txt), OUT/tree.tsv (node table, private), OUT/{dump,tree}.{out,err,trace}; the §RVTIO_NONET lines are in the .err files.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=${NWCIO_SRC:-$HOME/.cache/rvt_bridge/src/NwcIO-0.22.0}; PIN=${NWCIO_PIN:-bf51cf9}
BIN=${DUMP_BIN:-$(bash "$HERE/build.sh" | tail -1)}
mkdir -p "$OUT/streams"
export DOTNET_ROOT=${DOTNET_ROOT:-$HOME/.dotnet} PATH=$HOME/.dotnet:$PATH DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_EnableDiagnostics=0
NONET=${RVTIO_NONET_SH:-$HOME/.cache/rvt_bridge/work/rvtio_nonet.sh}
run() { # name args...
  local n=$1; shift
  /usr/bin/time -v systemd-run --user --scope --quiet -p MemoryMax=12G -p MemorySwapMax=0 -- \
    env RVTIO_SRC="$SRC" RVTIO_PIN="$PIN" RVTIO_BIN="$BIN" RVTIO_NONET_LOG="$OUT/$n.trace" bash "$NONET" "$@" > "$OUT/$n.out" 2> "$OUT/$n.err"
}
run dump "$NWD_FILE" "$OUT/streams" LcTlTimelinerElement LcTlSimulateDurationElement LcTlSimulateTimeElement LcOpSelectionSetsElement LcOpGuidStore
run tree --tree "$NWD_FILE" "$OUT/tree.tsv"
