# ⚠ DO NOT REMOVE — Scope: the FACTS RULE witness of the film "NL Talk on site". READ ITS OUTPUT: it prints PASS / FAIL / INCONCLUSIVE, never PASS when it judged nothing.
# ISSUE THIS PROVES OR DISPROVES: a number or an answer spoken / captioned / written on the end card that did NOT come from the take's own log (the storyboard's 39 / 83 are examples, not facts).
#   F1 provenance: every caption / spoken text is, word for word, a `§NL_VOICE say "<line>"` of the take (app) or a `§FILM_WORKER say "<word>"` (worker) — nothing authored.
#   F2 every number in the captions and in the end-card text occurs in a fact-bearing line of the take log (§NL_VOICE say/walk ask, §FILM_FACT, §NL_TAB answer/select, §FOCUS_ELEM) —
#      only "CC BY 3.0" (a licence name, not a fact about the model) is exempt, and it is printed as exempt.
#   RED control: the same judge over the captions with one planted number (99) must FAIL, else INCONCLUSIVE (a judge that cannot fail is not a witness).
# Run: python3 facts_check.py <take.log> <caption_texts.json> <opener.html>
import sys, re, json
log = open(sys.argv[1]).read().splitlines(); caps = json.load(open(sys.argv[2])); html = open(sys.argv[3]).read()
FACT = re.compile(r'§NL_VOICE say |§NL_VOICE walk ask |§FILM_FACT |§NL_TAB answer |§NL_TAB select |§FOCUS_ELEM')
fact_lines = [l for l in log if FACT.search(l)]
say = {json.loads(m.group(1)) for l in log for m in [re.search(r'§NL_VOICE say (".*")$', l)] if m}
wsay = {json.loads(m.group(1)) for l in log for m in [re.search(r'§FILM_WORKER say (".*") dur=', l)] if m}
st = html[html.index('const STR = {'):html.index("let LANG='en'")]
card = [x for x in re.findall(r"\['([^']+)','#", st)] + re.findall(r"'((?:[^'\\]|\\.)*)'", st[st.index('notes:'):])
card = [c.replace("\\'", "'") for c in card]
EXEMPT = 'CC BY 3.0'
def nums(t): return re.findall(r'\d[\d,.]*\d|\d', t.replace(EXEMPT, ''))
ASK = [l for l in log if '§NL_VOICE walk ask ' in l]; ANS = [l for l in log if re.search(r'§NL_TAB (answer|select) ', l)]
def sources(t):   # where a number of this text must come from: an ask line from the walk's `walk ask` item; any other app line from the turn's own answer / select line; the rest from any fact line
    return ('walk ask', ASK) if t.startswith('Do you wish to ') else ('answer/select', ANS) if t in say or t.startswith('There are ') or t.startswith('Showing ') else ('fact line', fact_lines)
def judge(texts, label):
    bad = []; judged = 0
    for t in texts:
        what, pool = sources(t)
        for n in nums(t):
            judged += 1; key = n.replace(',', '')
            hit = next((l for l in pool if re.search(r'(?<![\d.])' + re.escape(n) + r'(?![\d])', l) or re.search(r'(?<![\d.])' + re.escape(key) + r'(?![\d])', l)), None)
            if hit: print(f'§FILM_FACTCHECK {label} number {n} in {t!r} <- [{what}] {hit.strip()[:110]}')
            else: bad.append((n, t))
    return judged, bad
print(f'§FILM_FACTCHECK take_fact_lines={len(fact_lines)} app_say_lines={len(say)} worker_words={len(wsay)} captions={len(caps)} card_texts={len(card)}')
for t in card:
    if EXEMPT in t: print(f'§FILM_FACTCHECK exempt {EXEMPT!r} (a licence name) in {t!r}')
prov = [t for t in caps if t not in say and t not in wsay]
print(f'§FILM_FACTCHECK F1 provenance: {len(caps) - len(prov)}/{len(caps)} caption texts are a take line' + (f' — NOT FROM THE TAKE: {prov}' if prov else ''))
j, bad = judge(caps + card, 'F2'); print(f'§FILM_FACTCHECK F2 numbers judged={j} not_in_take={len(bad)} {bad if bad else ""}')
reds = []
for planted in ('There are 99 doors on Level 3.', 'Do you wish to and on level 7?', 'Showing 84 slabs.'):
    jr, badr = judge([planted], 'RED'); reds.append(len(badr) > 0); print(f'§FILM_FACTCHECK RED control {planted!r}: {"FAILS as it must" if badr else "NOT DETECTED"}')
red = all(reds)
if not fact_lines or not caps or j == 0: v = 'INCONCLUSIVE (nothing judged)'
elif not red: v = 'INCONCLUSIVE (red control not detected)'
elif prov or bad: v = 'FAIL'
else: v = 'PASS'
print(f'§FILM_FACTCHECK verdict={v}')
sys.exit(0 if v == 'PASS' else 1)
