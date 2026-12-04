#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — assembly of "NL Tab — Part 2: Voice Control BIM-ERP" (prompts/FILM_NL_TALKBOX.md PART 2; adapted from film_nl_tab_assemble.py; house style bim-compiler prompts/FILM_NARRATION.md ▶ PLAYBOOK C).
# PART 2 additions: (a) the USER's clips (the SAME wavs the take played into the fake microphone, §FILM_USER lines) are mixed into the soundtrack at the measured start of their play; narrators wait for them (+0.35 s);
#   captions for the user's lines read `heard -> snapped` from the take's own §FILM_VOICE line; (b) FILM_SPK_M (the faster male voice) is passed to the fitter; (c) rows whose beat is not in the take are skipped (§ASM_NOTE); (d) chapter cards = positions.
# READ THE LOG AFTER EVERY RUN (§ASM lines): exit code is not evidence.
# In: the take dir (take.log + raw.webm from prompts/film_nl_tab_rec.js) and the FILLED narration TSV (prompts/film_narration_fill.js; rows id·lang·source·SHORT·DETAIL,
#     id suffix = where the voice starts: none = the beat's start + 0.3 s · _m = the beat's §FILM_MARK · _r = its §FILM_READY).
# Steps: (1) the video clock: the stage's white sync mark (§FILM_SYNC / §FILM_SYNC2) found in raw.webm → log time ↔ video time (offset + drift);
#   (2) voice the DETAIL lines once with room to spare (Kokoro v3 fitter, the Do-Once voices) → each row's measured length;
#   (3) each beat is cut to its voices + 1.3 s (never past the beat's end; at most LEAD s of footage before its first voice);
#   (4) chapter cards = their OWN silent 3.6 s plain dark segments between beats (ImageMagick, house typography), the roadmap card, the end card;
#   (5) every segment re-measured in frames (ffprobe -count_frames) → cues from the MEASURED starts; (6) the fit for real (room = up to the next cue / the segment end);
#   (7) mux: film_narration_mux.py (adelay per clip, amix, loudnorm −16 LUFS, captions burned from the .ass).
# usage: film_nl_voice_assemble.py <take dir> <filled.tsv> <work dir> <out.mp4>
import os, re, sys, json, subprocess, shutil
TAKE, TSV, WORK, OUT = sys.argv[1:5]
WAVDIR = os.environ.get('FILM_WAVS', os.path.expanduser('~/Videos/nl_tab_film/part2/wav')); MAN = json.load(open(os.path.join(WAVDIR, 'manifest.json')))
BC = '/home/red1/bim-compiler/prompts'
PY = os.path.expanduser('~/.local/share/film_narration/venv/bin/python')
FPS, W, H, BG = 25, 1920, 1080, '#0b0f17'
CARD_SEC, ROAD_SEC, END_SEC, TAIL, LEAD, FREEZE = 3.6, 5.2, 5.6, 1.1, 3.5, 0.12   # FREEZE: in the action phase each distinct picture is held at most 3 frames
VOX = dict(os.environ); VOX.update(FILM_VOX_F='af_kore', FILM_VOX_M='am_onyx', FILM_VOX_SPEED='0.92'); VOX.setdefault('FILM_SPK_M', '1.06')   # the faster male voice (owner 2026-12-05, for upcoming films): the fitter knob FILM_SPK_M   # 2026-12-05 'v2 cut': the OLDER tempo is back (owner: "use back the older voice tempo. This is too low tone") = the fitter's default FILM_SPK_M 0.97; the 1.10 knob is no longer set here
os.makedirs(WORK, exist_ok=True)
logf = open(os.path.join(WORK, 'assemble.log'), 'a')
def L(s): print(s, flush=True); logf.write(s + '\n'); logf.flush()
def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode: L('§ASM_CMD_FAIL rc=%d %s\n%s' % (r.returncode, ' '.join(cmd)[:300], r.stderr[-1500:])); sys.exit(1)
    return r
def frames(p): return int(run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', p]).stdout.strip())

# ── (1) the take log + the video clock ──
beats, order, chapters, sync = {}, [], [], {}
for l in open(os.path.join(TAKE, 'take.log')):
    m = re.match(r'§FILM_(BEAT|READY|MARK|BEAT_END) (\S+) t=([\d.]+)', l)
    if m:
        k, i, t = m.group(1), m.group(2), float(m.group(3))
        if k == 'BEAT': beats[i] = {'start': t}; order.append(i)
        else: beats[i][{'READY': 'ready', 'MARK': 'mark', 'BEAT_END': 'end'}[k]] = t
    m = re.match(r'§FILM_CHAPTER (\d+) t=([\d.]+)', l)
    if m: chapters.append((int(m.group(1)), float(m.group(2))))
    m = re.match(r'§FILM_(SYNC2?) on t=([\d.]+) painted_t=([\d.]+)', l)
    if m: sync[m.group(1)] = (float(m.group(2)) + float(m.group(3))) / 2
userclips, voices = {}, {}   # beat -> [(id, take t, speech end)] ; id -> (heard, snapped, said)
for l in open(os.path.join(TAKE, 'take.log')):
    m = re.match(r'§FILM_USER (\S+) (\S+) t=([\d.]+) end=([\d.]+)', l)
    if m: userclips.setdefault(m.group(1), []).append((m.group(2), float(m.group(3)), float(m.group(4))))
    m = re.match(r'§FILM_VOICE (\S+) said=(".*?") heard=(".*?") snapped=(null|".*?") expected', l)
    if m: voices[m.group(1)] = (json.loads(m.group(3)), None if m.group(4) == 'null' else json.loads(m.group(4)), json.loads(m.group(2)))
RAW = os.path.join(TAKE, 'raw.webm')
# the video clock: the stage draws floor(performance.now()/40) as 16 bits (12x6 px each) at (0,1074) in every frame; §FILM_CLOCK pairs the take clock with the page clock.
# (Playwright's video timestamps drift from the page by up to ~20 s while software GL is busy: a mark shown for 1.2 s at t=16 s never reached the video.)
clk = None
for l in open(os.path.join(TAKE, 'take.log')):
    m = re.match(r'§FILM_CLOCK node_t=([\d.]+) page_ms=([\d.]+)', l)
    if m: clk = (float(m.group(1)), float(m.group(2)))
if not clk: L('§ASM_FAIL no §FILM_CLOCK in the take log'); sys.exit(1)
pr = subprocess.run(['ffmpeg', '-v', 'error', '-i', RAW, '-vf', 'crop=192:6:0:1074,scale=16:1:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True)
buf = pr.stdout; nfr = len(buf) // 16; codes = []
for k in range(nfr):
    px = buf[16 * k:16 * k + 16]
    codes.append(sum((1 << (15 - i)) for i, v in enumerate(px) if v > 128))   # threshold at mid-grey (the 1 Mbit/s VP8 softens the 12x6 cells); misreads are caught by the monotonic filter below
# unwrap 16 bits + keep a monotonic run (a code that goes backwards or jumps > 20 s ahead is a misread)
un, last, base, bad = [], None, 0, 0
for ci, c in enumerate(codes):
    if c is None: un.append(None); continue
    v = c + base
    if last is not None and v < last - 30000: base += 65536; v += 65536
    nxt = [x + base for x in codes[ci + 1:ci + 3] if x is not None]
    if last is not None and (v < last or (v > last + 500 and not (len(nxt) == 2 and all(0 <= x - v <= 50 for x in nxt)))): un.append(None); bad += 1; continue   # a big forward jump counts only when the next two frames agree (the browser sent nothing for a while)
    un.append(v); last = v
good = sum(1 for v in un if v is not None)
L('§ASM_CLOCK frames=%d decoded=%d rejected=%d first=%s last=%s node0=%.3f page0=%.1f' % (nfr, good, bad, next(v for v in un if v is not None), last, clk[0], clk[1]))
if good < nfr * 0.8: L('§ASM_FAIL the content clock is unreadable in too many frames'); sys.exit(1)
def vt(t):   # take time → the video time of the first frame whose content is at least that late
    target = int(((t - clk[0]) * 1000 + clk[1]) // 40)
    for k, v in enumerate(un):
        if v is not None and v >= target: return k / FPS
    return nfr / FPS
lagS = [(t, vt(t) - t) for t in (20, 60, 120, 180, 240) if t < (last * 40 - clk[1]) / 1000 + clk[0]]
L('§ASM_LAG video-minus-take ' + ' '.join('t=%d:%+.2fs' % x for x in lagS))

# ── (2) the voices once, with room to spare → their lengths ──
rows = [l.rstrip('\n').split('\t') for l in open(TSV) if l.strip()]
for r in list(rows):
    if re.match(r'(.+?)(_m|_r)?$', r[0]).group(1) not in beats: L('§ASM_NOTE row %s skipped: its beat is not in the take' % r[0]); rows.remove(r)
left = [r[0] for r in rows if '{' in r[3] + r[4]]
if left: L('§ASM_FAIL unfilled placeholders in ' + ','.join(left)); sys.exit(1)
MD = os.path.join(WORK, 'measure'); os.makedirs(MD, exist_ok=True); shutil.copy(BC + '/film_narration_ass_head.txt', os.path.join(MD, 'ass_head.txt'))
open(os.path.join(MD, 'm.tsv'), 'w').write(''.join('\t'.join([r[0], '0', '60', r[2], r[3], r[4]]) + '\n' for r in rows))
dur = {}
mlog = run([PY, BC + '/film_narration_fit_kokoro_v3.py', 'm.tsv', 'm', '1.15'], cwd=MD, env=dict(VOX, FILM_SEC='60')).stdout
open(os.path.join(MD, 'measure_fit.log'), 'w').write(mlog)
for l in mlog.split('\n'):
    m = re.match(r'§NARR_FIT (\S+) .* dur=([\d.]+) -> (\S+)', l)
    if m: dur[m.group(1)] = float(m.group(2))
L('§ASM_MEASURE rows=%d voiced=%d total=%.1f s' % (len(rows), len(dur), sum(dur.values())))
byBeat = {}
for r in rows:
    m = re.match(r'(.+?)(_m|_r)?$', r[0]); b, suf = m.group(1), m.group(2) or ''
    if b not in beats: L('§ASM_FAIL row %s: no beat %s in the take' % (r[0], b)); sys.exit(1)
    byBeat.setdefault(b, []).append((suf, r[0]))

# ── (3) each beat cut to its voices, on the CONTENT clock ──
# Software GL: while the viewer draws its focus view the browser sends no new frame for seconds (the video repeats one picture). A run of identical
# content (same clock code) longer than FREEZE s, between a beat's start and its READY (the waiting while the viewer draws), is shortened to FREEZE s; the total
# per beat is logged in §ASM_BEAT. After READY nothing is shortened (the holds under the voices keep real time). Nothing is reordered.
FREEZE_FR = int(round(FREEZE * FPS))
def code_at(t): return int(((t - clk[0]) * 1000 + clk[1]) // 40)
def raw_at(t):   # first raw frame whose content is at least t (take time)
    c = code_at(t)
    for k, v in enumerate(un):
        if v is not None and v >= c: return k
    return nfr
def kept_frames(t0, t1, tc):   # raw indices from t0 to t1; frozen runs capped only before tc (the action phase, up to READY); also the seconds removed
    k0, k1, kc = raw_at(t0), raw_at(t1), raw_at(tc); out, run_, prev, cut = [], 0, None, 0
    for k in range(k0, k1):
        v = un[k] if un[k] is not None else prev
        run_ = run_ + 1 if v == prev else 0; prev = v
        if run_ < FREEZE_FR or k >= kc: out.append(k)
        else: cut += 1
    return out, cut / FPS
def local_of(kept, t):   # output seconds (inside the segment) of take time t
    k = raw_at(t)
    for i, x in enumerate(kept):
        if x >= k: return i / FPS
    return len(kept) / FPS
segs, cues = [], []   # segs: ('beat', id, kept raw frames, voices[(row, local_start)]) or ('card', name, png, sec)
for b in order:
    if b not in byBeat: L('§ASM_NOTE beat %s has no voice row (not in the film)' % b); continue
    B = beats[b]; kept, cut = kept_frames(B['start'], B['end'], B['ready'])
    anc = {'': local_of(kept, B['start'] + 0.3), '_m': local_of(kept, B['mark']) if 'mark' in B else None, '_r': local_of(kept, B['ready'])}
    ev = [(local_of(kept, tp), 'user', cid, local_of(kept, tp) + (te - tp)) for cid, tp, te in userclips.get(b, [])]   # the user's clips: at their play start, audible until speech_end
    for suf, rid in byBeat[b]: ev.append((anc[suf], 'row', rid, None))
    ev.sort(key=lambda e: e[0]); end, vs, us = 0.0, [], []
    for at, kind, rid, ue in ev:
        if kind == 'user': us.append((rid, at)); end = max(end, ue)
        else: st = max(at, end + 0.35); vs.append((rid, st)); end = st + dur[rid]
    first = min([x[1] for x in vs] + [x[1] for x in us])
    a0 = max(0.0, first - LEAD); a1 = min(len(kept) / FPS, max(anc['_r'] + 0.8, end + TAIL))
    kk = kept[int(round(a0 * FPS)):int(round(a1 * FPS))]
    segs.append(('beat', b, kk, [(rid, st - a0) for rid, st in vs], [(cid, st - a0) for cid, st in us]))
    L('§ASM_BEAT %s take %.2f-%.2f · kept %.2f s of %.2f (freezes shortened by %.2f s) · cut %.2f s · voices %s' % (b, B['start'], B['end'], len(kept) / FPS, (raw_at(B['end']) - raw_at(B['start'])) / FPS, cut, len(kk) / FPS,
      ' '.join('%s@%.2f+%.2f' % (rid, st - a0, dur[rid]) for rid, st in vs) + ' · user ' + ' '.join('%s@%.2f' % (cid, st - a0) for cid, st in us)))

# ── (4) the cards (house typography; nothing in the bottom 230 px) ──
CARDS = {2: ('ASK BY VOICE', 'Say a question. The tree opens as the words arrive.'),   # storyboard id -> (title, line); the kicker is "CHAPTER <position in this take's order>"
         3: ('RUN BY VOICE', 'The same features, by name.'),
         4: ('SET BY VOICE', 'Even a panel\'s setting. The canvas follows.'),
         5: ('WHEN IT DOES NOT HEAR YOU', 'Nothing runs. It says so.'),
         6: ('THE ERP, THE SAME WAY', 'The company\'s menu, the same voice.'),
         7: ('A FINAL ACT ASKS FIRST', 'Anything final waits for your yes.')}
ROAD = ('CHAPTER %d  ·  NOT BUILT YET', 'WHAT COMES', 'NEXT', ['Both apps as one tree, two roots', 'A glow when scrubbing the timeline', 'Real-room microphones'])
FONT, FONTB = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def split2(t):
    w = t.split(' '); k = max(1, len(w) // 2) if len(w) > 2 else 1
    return (' '.join(w[:k]), ' '.join(w[k:])) if len(w) > 1 else (t, '')
def card_png(name, kicker, t1, t2, lines, small=()):
    p = os.path.join(WORK, 'card_%s.png' % name)
    y0 = -370 if small else -200 if len(lines) > 1 else -170
    cmd = ['convert', '-size', '%dx%d' % (W, H), 'xc:' + BG, '-gravity', 'center',
           '-font', FONTB, '-pointsize', '34', '-fill', '#FF6B78', '-annotate', '+0%+d' % y0, kicker,
           '-pointsize', '120', '-fill', '#F3EEE8', '-annotate', '+0%+d' % (y0 + 110), t1,
           '-fill', '#FF6B78', '-annotate', '+0%+d' % (y0 + 240), t2, '-font', FONT, '-pointsize', '40', '-fill', '#C9C3BC']
    for k, ln in enumerate(lines): cmd += ['-annotate', '+0%+d' % (y0 + 345 + 58 * k), ln]
    cmd += ['-pointsize', '27', '-fill', '#8f98a8']
    for k, ln in enumerate(small): cmd += ['-annotate', '+0%+d' % (y0 + 345 + 58 * len(lines) + 30 + 34 * k), ln]
    run(cmd + [p])
    band = float(run(['convert', p, '-crop', '1920x230+0+850', '-format', '%[fx:mean]', 'info:']).stdout)
    bgm = float(run(['convert', '-size', '10x10', 'xc:' + BG, '-format', '%[fx:mean]', 'info:']).stdout)
    L('§ASM_CARD %s bottom230_mean=%.4f background=%.4f %s' % (name, band, bgm, 'EMPTY' if abs(band - bgm) < 1e-4 else 'NOT EMPTY'))
    return p
def facts():
    f = {}
    for l in open(os.path.join(TAKE, 'take.log')):
        m = re.match(r'§FILM_FACT (\S+) ?(.*)$', l)
        if m: f[m.group(1)] = m.group(2)
    return f
F = facts()
END = ('BIM OOTB  ·  THE NL TAB  ·  PART 2', 'VOICE CONTROL', 'BIM-ERP', ['freedom from zero learning curve..'],
       ['Recorded live in one take: the viewer, then the ERP, with the NL tab beside them (headless Chromium, software rendering);',
        'the waits while it drew the 3D view are shortened in the edit. Every command is a synthetic voice played into the page\'s',
        'microphone and heard by the page\'s own offline recogniser; every number was read from the page during the take.',
        'The 40 MB speech model downloads once, the first time voice is turned on; it was already stored in this browser.',
        'Model: HHS Office, the public sample (%s elements in the file).  Contact: red1org@gmail.com' % format(int(float(F['nl_elements'])), ',')])
chap_at = {}   # chapter n -> index of the first beat after it
pos = {n: i + 1 for i, (n, t) in enumerate(chapters)}   # position in this take's order
for n, t in chapters:
    k = next((i for i, s_ in enumerate(segs) if s_[0] == 'beat' and beats[s_[1]]['start'] >= t - 1e-3), None)
    if k is not None: chap_at.setdefault(k, []).append(n)
out = [('card', 'open', card_png('open', END[0], END[1], END[2], END[3], END[4]), END_SEC)]   # the title card OPENS the film
for i, s_ in enumerate(segs):
    for n in chap_at.get(i, []):
        if n in CARDS: t_, ln_ = CARDS[n]; a_, b_ = split2(t_); out.append(('card', 'ch%d' % n, card_png('ch%d' % n, 'CHAPTER %d' % pos[n], a_, b_, [ln_]), CARD_SEC))
        elif n == 8: out.append(('card', 'roadmap', card_png('roadmap', ROAD[0] % pos[8], ROAD[1], ROAD[2], ROAD[3]), ROAD_SEC))
    out.append(s_)
L('§ASM_ORDER chapters in take order: ' + ' '.join('%d@%d' % (n, pos[n]) for n, t in chapters))

# ── (5) the segments, each re-measured in frames ──
SD = os.path.join(WORK, 'segs'); os.makedirs(SD, exist_ok=True)
parts, t, plan, ucues = [], 0.0, [], []
for k, s in enumerate(out):
    p = os.path.join(SD, 's%02d_%s.mp4' % (k, s[1]))
    if s[0] == 'card':
        sec = s[3]; run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-framerate', str(FPS), '-i', s[2], '-t', '%.3f' % sec, '-vf', 'fade=in:st=0:d=0.4,fade=out:st=%.3f:d=0.4,format=yuv420p' % (sec - 0.4),
                         '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-tune', 'stillimage', '-r', str(FPS), p])
    else:
        kk = s[2]; runs = []
        for x in kk:
            if runs and x == runs[-1][1] + 1: runs[-1][1] = x
            else: runs.append([x, x])
        sel = '+'.join('between(n\\,%d\\,%d)' % (a_, b_) for a_, b_ in runs)
        ss = max(0, kk[0] / FPS - 2.0); base = int(round(ss * FPS))
        sel = '+'.join('between(n\\,%d\\,%d)' % (a_ - base, b_ - base) for a_, b_ in runs)
        open(p + '.vf', 'w').write("select='%s',setpts=N/(%d*TB),drawbox=x=0:y=1068:w=210:h=12:color=0x0b0f17@1:t=fill,format=yuv420p" % (sel, FPS))
        run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % ss, '-i', RAW, '-t', '%.3f' % ((kk[-1] + 2) / FPS - ss), '-filter_script:v', p + '.vf', '-an', '-fps_mode', 'passthrough', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', p])
        L('§ASM_RUNS %s runs=%d frames=%d' % (s[1], len(runs), len(kk)))
    n = frames(p); d = n / FPS
    L('§ASM_SEG %02d %-6s %-12s frames=%d dur=%.2f at=%.2f' % (k, s[0], s[1], n, d, t))
    if s[0] == 'beat':
        for rid, lt in s[3]: cues.append((rid, t + lt, t + d))
        for cid, lt in s[4]: ucues.append((cid, t + lt))
    parts.append(p); t += d
TOTAL = t
lst = os.path.join(WORK, 'list.txt'); open(lst, 'w').write(''.join("file '%s'\n" % p for p in parts))
SILENT = os.path.join(WORK, 'silent.mp4')
if os.path.exists(SILENT): os.remove(SILENT)
run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', SILENT])
L('§ASM_SILENT %s segments=%d frames=%d (sum of segments %d) total=%.2f s' % (SILENT, len(parts), frames(SILENT), round(TOTAL * FPS), TOTAL))

# ── (6) the fit for real: cue = the measured start; room = up to the next cue (or the end of its segment) ──
FD = os.path.join(WORK, 'fit'); os.makedirs(FD, exist_ok=True)
head = open(BC + '/film_narration_ass_head.txt').read().replace('Style: Credit,', 'Style: U,DejaVu Sans,40,&H00C8FFB4,&H00FFFFFF,&H90000000,&H00000000,1,0,0,0,100,100,0,0,1,2.6,0,2,260,260,175,1\nStyle: Credit,', 1)
open(os.path.join(FD, 'ass_head.txt'), 'w').write(head)   # + a style for the USER's captions (above the narrators' two lines)
R = {r[0]: r for r in rows}; lines = []
for j, (rid, c, segend) in enumerate(cues):
    nxt = cues[j + 1][1] if j + 1 < len(cues) and cues[j + 1][1] < segend + 0.01 else segend
    lines.append('\t'.join([rid, '%.3f' % c, '%.3f' % max(nxt, c + dur[rid] + 0.32), R[rid][2], R[rid][3], R[rid][4]]))
open(os.path.join(FD, 'nl.tsv'), 'w').write('\n'.join(lines) + '\n')
fl = run([PY, BC + '/film_narration_fit_kokoro_v3.py', 'nl.tsv', 'nl', '1.15'], cwd=FD, env=dict(VOX, FILM_SEC='%.3f' % TOTAL)).stdout
open(os.path.join(FD, 'fit.log'), 'w').write(fl)
picks = re.findall(r'§NARR_FIT \S+ .*-> (DETAIL(?: x[\d.]+)?|SHORT|SKIP)', fl)
L('§ASM_FIT DETAIL=%d SHORT=%d SKIP=%d tone_WRONG=%d (fit log %s)' % (sum(p.startswith('DETAIL') for p in picks), picks.count('SHORT'), picks.count('SKIP'), fl.count(' WRONG '), os.path.join(FD, 'fit.log')))

# ── (6b) the USER's clips: the SAME wavs, at the measured start of their play; captions = the take's own heard -> snapped ──
def ts_(x): return '%d:%02d:%05.2f' % (x // 3600, x % 3600 // 60, x % 60)
ev, ptsv = [], open(os.path.join(FD, 'nl_plan.tsv')).read()
for cid, cs in ucues:
    wav = os.path.join(WAVDIR, cid + '.wav'); ptsv += '%s\t%.3f\t%s\n' % (cid, cs, wav)
    h, sn, said = voices[cid]; m = MAN[cid]
    txt = (('heard \u201c%s\u201d \u2192 not one of the choices; nothing runs' % h) if h else 'heard words outside the list \u2192 not one of the choices; nothing runs') if sn is None else ('heard \u201c%s\u201d' % h if h == sn else 'heard \u201c%s\u201d \u2192 understood as \u201c%s\u201d' % (h, sn))
    ev.append('Dialogue: 0,%s,%s,U,%s,0,0,0,,%s' % (ts_(cs + m['speech_start_s']), ts_(cs + m['speech_end_s'] + 2.2), cid, txt))
    L('§ASM_USER %s play@%.2f speech %.2f-%.2f s · caption: %s' % (cid, cs, cs + m['speech_start_s'], cs + m['speech_end_s'], txt))
open(os.path.join(FD, 'nl_plan.tsv'), 'w').write(ptsv)
open(os.path.join(FD, 'nl.ass'), 'a').write('\n'.join(ev) + '\n')
L('§ASM_USERMIX %d user clips mixed into the soundtrack (narrators wait for them) ' % len(ucues))
# ── (7) mux ──
r = subprocess.run(['python3', BC + '/film_narration_mux.py', 'nl', SILENT, OUT], cwd=FD, env=dict(os.environ, FILM_SEC='%.3f' % TOTAL), capture_output=True, text=True)
L((r.stdout + r.stderr).strip())
json.dump({'total': TOTAL, 'cues': cues, 'ucues': ucues, 'segments': [(s[0], s[1]) for s in out]}, open(os.path.join(WORK, 'plan.json'), 'w'), indent=1)
L('§ASM_DONE out=%s total=%.2f s' % (OUT, TOTAL))
