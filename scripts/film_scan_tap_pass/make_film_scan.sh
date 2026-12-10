#!/usr/bin/env bash
# ⚠ DO NOT REMOVE — Scope: run order of the film "Scan. Tap. Pass." (prompts/FILM_NL_TALKBOX.md PART 10). READ every log after every step; an exit code is not evidence.
# Needs: OOTB=<a FROZEN worktree of origin/main> exported (the take serves it, the witnesses run in it); FIX_PR=<#nnnn> (the glasses fix, on the last card); the Kokoro venv, ffmpeg, faster-whisper (medium.en).
#   CPU only: software GL, headless, never headed, never the GPU. The film is written to <out.mp4> and is NEVER committed.
# Run: make_film_scan.sh <runDir> <out.mp4>        REBUILD=1 reuses the take (a new build only)
set -uo pipefail
D=$(cd "$(dirname "$0")" && pwd); W=$1; OUT=$2; PY=$HOME/.local/share/film_narration/venv/bin/python; mkdir -p "$W/work"
: "${OOTB:?OOTB=<frozen worktree of origin/main>}"; [ -e "$OOTB/node_modules" ] || ln -s "$HOME/bim-ootb/node_modules" "$OOTB/node_modules"   # the node witnesses read sql.js / espree from there (git-excluded)
# 1. the witnesses whose verdicts the last card shows, on the frozen tree
: > "$W/witnesses.log"
for w in witness_anchor_read witness_signpost_walk witness_sim_readers witness_whats_here witness_here_offers witness_stop_work witness_loc_overlay witness_qr_anchor_pick witness_pick_talk; do
  (cd "$OOTB" && timeout 900 node "viewer/tests/$w.js" > "$W/wit_$w.out" 2>&1); grep -ahE '^§W-[A-Z-]+ checks=' "$W/wit_$w.out" | tail -1 | tee -a "$W/witnesses.log"
done
# 2. the take (two phones, offline, real pages)
if [ -z "${REBUILD:-}" ]; then node "$D/take_scan.js" "$W/take" > "$W/take.run" 2>&1; grep -E '§FILM_TAKE|§FILM_OFFLINE requests|§FILM_MEM' "$W/take.run"; fi
grep -q 'TAKE REJECTED' "$W/take/take.log" && { echo "§FILM_TAKE rejected: read $W/take/take.log"; exit 3; }
# 3. the planted-request control, the last card, the build, the film witness
node "$D/offline_control.js" "$W/offline_control.log"
python3 "$D/last_card.py" "$W" || exit 4
$PY "$D/build_scan.py" "$W/take" "$W/work" "$OUT" || exit 5
$PY "$D/film_witness_scan.py" "$OUT" "$W/work" "$W/take" "$W/offline_control.log" | tee "$W/film_witness.log"
