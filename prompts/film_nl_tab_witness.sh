#!/bin/bash
# ⚠ DO NOT REMOVE — witness of the NL-tab film's master (prompts/FILM_NL_TALKBOX.md): numbers, not a listen. READ THE OUTPUT.
# usage: film_nl_tab_witness.sh <master.mp4> <work dir (plan.json)> <take dir> <contact.png>
M="$1"; WK="$2"; TK="$3"; CS="$4"
echo "§W duration_s=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$M")"
echo "§W frames=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$M") silent_frames=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$WK/silent.mp4")"
echo "§W silences>=4s (n=-40dB):"; ffmpeg -v info -i "$M" -af silencedetect=n=-40dB:d=4 -vn -f null - 2>&1 | grep -o "silence_\(start\|end\): [0-9.]*\( | silence_duration: [0-9.]*\)\?" | paste - - | sed 's/^/   /'
echo "§W loudness: $(ffmpeg -v info -i "$M" -af ebur128 -vn -f null - 2>&1 | grep -A2 'Integrated loudness' | grep ' I:' | tr -s ' ')"
echo "§W take: pageerr=$(grep -c '^§PAGEERR' "$TK/take.log") console_err=$(grep -c '^§CONSOLE_ERR' "$TK/take.log")"
# contact sheet: one frame per chapter (0-7), the middle of each chapter's chosen beat, from plan.json's measured cues
python3 - "$WK/plan.json" "$M" "$CS" <<'EOF'
import json, sys, subprocess, os
P, M, CS = sys.argv[1:4]; p = json.load(open(P)); cues = {c[0]: (c[1], c[2]) for c in p['cues']}
pick = [('0', 'b0_after_r'), ('1', 'b1_pick_r'), ('2', 'b2_pick_r'), ('3', 'b3_q2_m'), ('4', 'b4_ask_r'), ('5', 'b5_cols_r'), ('6', 'b6_health_r'), ('7', 'b7_id_m')]
fs = []
for ch, rid in pick:
    c, e = cues[rid]; t = min(e - 0.3, c + 1.6); f = CS + '.%s.png' % ch
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % t, '-i', M, '-frames:v', '1', '-vf', 'scale=640:360', f], check=True); fs.append(f)
    print('§W contact ch%s %s t=%.2f' % (ch, rid, t))
subprocess.run(['montage'] + fs + ['-tile', '4x2', '-geometry', '+4+4', '-background', '#222', CS], check=True)
for f in fs: os.remove(f)
print('§W contact sheet ' + CS)
EOF
