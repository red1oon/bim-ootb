# ⚠ DO NOT REMOVE — Scope: the LAST CARD of the film "Scan. Tap. Pass." (prompts/FILM_NL_TALKBOX.md PART 10; bim-compiler prompts/FILM_NARRATION.md "THE LAST CARD OF EVERY FILM" + "THE OWNER'S EMAIL ON THE LICENCE BLOCK" + "ALWAYS GIVE A GUIDE LINK").
#   Every number on the card is READ here from a log of this run (the witnesses' verdict lines, the take's §FILM_OFFLINE / §FILM_MEM lines, the planted-request control, the guide's HTTP check); a value not found = the card is REFUSED.
#   READ <work>/last_card.log after every run.
# Run: python3 last_card.py <runDir>      (reads <runDir>/witnesses.log, take/take.log, offline_control.log; writes <runDir>/work/last_card.json)
import sys, os, re, json, subprocess
W = os.path.abspath(sys.argv[1]); os.makedirs(f'{W}/work', exist_ok=True); LOG = open(f'{W}/work/last_card.log', 'w')
def L(m): print(m, flush=True); LOG.write(m + '\n')
def refuse(m): L('§FILM_CARD REFUSED ' + m); sys.exit(2)
wl = open(f'{W}/witnesses.log').read(); tl = open(f'{W}/take/take.log').read(); oc = open(f'{W}/offline_control.log').read()
# the witnesses (their own verdict lines, run on the frozen tree by make_film_scan.sh)
WIT = ['W-ANCHOR-READ', 'W-SIGNPOST-WALK', 'W-SIM-READERS', 'W-WHATS-HERE', 'W-HERE-OFFERS', 'W-STOP-WORK', 'W-LOC-OVERLAY', 'W-QR-ANCHOR-PICK', 'W-PICK-TALK']
ver = []
for w in WIT:
    m = re.search(r'§' + re.escape(w) + r' checks=(\d+) fail=(\d+) red=(\d+)/(\d+)[^\n]*verdict=(\w+)', wl)
    if not m: refuse(f'no verdict line for {w} in witnesses.log')
    if m.group(5) != 'PASS': refuse(f'{w} verdict={m.group(5)} (a card never shows a claim whose witness did not PASS)')
    ver.append(f'{w} {m.group(1)}/{m.group(2)} red {m.group(3)}/{m.group(4)}'); L(f'§FILM_CARD witness {m.group(0)[:120]}')
mo = re.findall(r'§FILM_OFFLINE requests=(\d+) blocked=(\d+) local=(\d+) failed=(\d+) nonlocal_responses=(\d+)', tl)
if not mo: refuse('no §FILM_OFFLINE line in the take')
rq, bk, lc, fl, nr = map(int, mo[-1])
if bk or nr: refuse(f'the take reached out (blocked={bk} nonlocal={nr})')
if 'verdict=PASS' not in oc: refuse('the planted-request control did not PASS')
mem = {}
for pg, step, mb, d in re.findall(r'§FILM_MEM page=(\w) step=(\w+) heapMB=([\d.]+) deltaMB=(-?[\d.]+)', tl): mem[(pg, step)] = (float(mb), float(d))
if not all(k in mem for k in (('h', 'ready'), ('h', 'end'), ('g', 'ready'), ('g', 'end'))): refuse('the take holds no §FILM_MEM ready/end lines for both phones')
GUIDE = 'https://red1oon.github.io/BIMCompiler/NLGuide/#scan-tap-or-pass-where-am-i'
page = subprocess.run(['curl', '-s', '-w', '\n%{http_code}', GUIDE.split('#')[0]], capture_output=True, text=True).stdout; http = page.rsplit('\n', 1)[-1]; anchor = 'id="scan-tap-or-pass-where-am-i"' in page
L(f'§FILM_GUIDE url={GUIDE} http={http} anchor={"Y" if anchor else "N"}')
if http != '200' or not anchor: refuse('the guide link does not resolve to a page with that section (close the guide gap first)')
prs = '#3860 pick by voice · #3864 one reader, one entry · #3866 signpost on the way · #3868 Scan button · #3871 tags as model elements · #3875 QR labels · #3878 / #3883 what is here · #3887 stopping to work · #3888 NFC / RFID mockup · ' + os.environ.get('FIX_PR', '#?') + ' glasses go live at the first confirmed point'
if '#?' in prs: refuse('FIX_PR (the glasses fix PR number) not given')
card = {'sections': [
    ['WHAT THIS LEARNED FROM', ['Web NFC (W3C, NDEFReader) and the Shape Detection API (BarcodeDetector): the browser\'s own readers, behind one entry (viewer/anchor_read.js)',
                                'NLMenu (Texas Instruments, 1983): offer only what can be understood next; the person answers yes or no',
                                'iDempiere M_Locator and R_Request (MRequest.java): the bins and the job record each walk serves']],
    ['CREDENTIALS', ['bim-ootb PRs ' + prs, 'Witnesses: ' + ' · '.join(ver),
                     f'This take: {rq} requests, all to this computer; outside requests {bk + nr}; a planted outside request was caught (offline control PASS)']],
    ['MEASURED COST', [f'Phone heap after a forced GC, end of the take vs the loaded page: site +{mem[("h", "end")][1]:.1f} MB over {mem[("h", "ready")][0]:.0f} MB (HHS Office) · warehouse +{mem[("g", "end")][1]:.1f} MB over {mem[("g", "ready")][0]:.0f} MB (GardenWorld). Measured in a headless browser on this computer, not on a phone.']],
    ['STAND-INS', ['Voices: Kokoro on this computer (narrator am_michael; the app\'s voice af_heart stands in for the device voice). NFC taps and the RFID gate reader are simulated (?simreaders=1); a QR read is the label\'s id fed to the app\'s one entry; walking = the camera moved in steps; the glasses are a mockup drawn from what the phone pushed. The opening and closing speaker is the project\'s author.']],
    ['GUIDE', [GUIDE]],
    ['LICENCE', ['MIT · github.com/red1oon/bim-ootb · contact red1org@gmail.com']]]}
json.dump(card, open(f'{W}/work/last_card.json', 'w'), indent=1); L('§FILM_CARD written ' + json.dumps(card)[:400])
