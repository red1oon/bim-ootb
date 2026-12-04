#!/bin/bash
# ⚠ DO NOT REMOVE — witness of the NL-tab Part 2 film's master (prompts/FILM_NL_TALKBOX.md PART 2): numbers, not a listen. READ THE OUTPUT.
# usage: film_nl_voice_witness.sh <master.mp4> <work dir (plan.json)> <take dir> <contact.png>
M="$1"; WK="$2"; TK="$3"; CS="$4"
echo "§W duration_s=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$M")"
echo "§W frames=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$M") silent_frames=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$WK/silent.mp4")"
echo "§W silences>=4s (n=-40dB):"; ffmpeg -v info -i "$M" -af silencedetect=n=-40dB:d=4 -vn -f null - 2>&1 | grep -o "silence_\(start\|end\): [0-9.]*\( | silence_duration: [0-9.]*\)\?" | paste - - | sed 's/^/   /'
echo "§W loudness: $(ffmpeg -v info -i "$M" -af ebur128 -vn -f null - 2>&1 | grep -A2 'Integrated loudness' | grep ' I:' | tr -s ' ')"
echo "§W take: pageerr=$(grep -c '^§PAGEERR' "$TK/take.log") console_err=$(grep -c '^§CONSOLE_ERR' "$TK/take.log") bugs=$(grep -c '^§FILM_BUG' "$TK/take.log") voice_ok=$(grep -c '^§FILM_VOICE .* OK ' "$TK/take.log") voice_wrong=$(grep -c '^§FILM_VOICE .* WRONG ' "$TK/take.log")"
python3 - "$WK/plan.json" "$M" "$CS" "$TK" <<'PYEOF'
import json, sys, subprocess, os, re
P, M, CS, TK = sys.argv[1:5]; p = json.load(open(P)); cues = {c[0]: (c[1], c[2]) for c in p['cues']}
man = json.load(open(os.path.expanduser('~/Videos/nl_tab_film/part2/wav/manifest.json')))
# (1) the user's clips really are in the soundtrack: mean level of the master in each clip's speech window (>-50 dB = audible; the narrators are silent there by construction)
bad = 0
for cid, cs in p['ucues']:
    s0 = cs + man[cid]['speech_start_s']; d = man[cid]['speech_end_s'] - man[cid]['speech_start_s']
    r = subprocess.run(['ffmpeg', '-v', 'info', '-ss', '%.2f' % s0, '-t', '%.2f' % d, '-i', M, '-af', 'volumedetect', '-vn', '-f', 'null', '-'], capture_output=True, text=True)
    mm = re.search(r'mean_volume: (-?[\d.]+) dB', r.stderr); mv = float(mm.group(1)) if mm else -99.0
    # any narrator row overlapping the speech window?
    ov = [rid for rid, (c, e) in cues.items() if c < cs + man[cid]['speech_end_s'] and c + 0.2 > s0]
    ok = mv > -50 and not ov; bad += (not ok)
    print('§W user_clip %s play@%.2f speech %.2f-%.2f mean=%.1f dB narrator_overlap=%s %s' % (cid, cs, s0, s0 + d, mv, ov or 'none', 'OK' if ok else 'BAD'))
print('§W user_clips n=%d bad=%d' % (len(p['ucues']), bad) + ('  INCONCLUSIVE: no user clip judged' if not p['ucues'] else ''))
# (2) contact sheet: one frame per chapter, the middle of each chosen row's cue
pick = [('1', 'b1_help_r'), ('2', 'b2_slabs_m'), ('3', 'b3_night_m'), ('4', 'b4_sun_r'), ('5', 'b5_pretty_m'), ('6', 'b6_sales_m'), ('7', 'b7_export_m'), ('9', 'b9_promise')]
fs = []
for ch, rid in pick:
    if rid not in cues: print('§W contact ch%s %s not in the film' % (ch, rid)); continue
    c, e = cues[rid]; t = min(e - 0.3, c + 1.6); f = CS + '.%s.png' % ch
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % t, '-i', M, '-frames:v', '1', '-vf', 'scale=640:360', f], check=True); fs.append(f)
    print('§W contact ch%s %s t=%.2f' % (ch, rid, t))
subprocess.run(['montage'] + fs + ['-tile', '4x2', '-geometry', '+4+4', '-background', '#222', CS], check=True)
for f in fs: os.remove(f)
print('§W contact sheet ' + CS)
PYEOF
