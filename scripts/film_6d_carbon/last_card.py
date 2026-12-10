#!/usr/bin/env python3
# ⚠ DO NOT REMOVE — Scope: the LAST CARD of the film "Whole-life carbon (6D)" (prompts/FILM_6D_CARBON.md "Last card"; bim-compiler FILM_NARRATION.md
#   "HOUSE STYLE — THE LAST CARD"): prior art (only sources this lane READ) · credentials (witness verdicts + PRs, read from THIS run's logs) · costs
#   (measured in the take) · licence + contact + the ÖKOBAUDAT attribution. REFUSES (exit 2) when a witness is not PASS or a value is missing.
# usage: last_card.py <runDir>    (reads <run>/wit_6d_wlc.out, <run>/wit_meshvol.out, <run>/take/take.log; writes <run>/work/last_card.json). Read the §LAST_CARD lines.
import sys, os, re, json
R = sys.argv[1]; W = os.path.join(R, 'work'); os.makedirs(W, exist_ok=True)
def rd(p): return open(os.path.join(R, p)).read()
def need(m, what):
    if not m: print(f'§LAST_CARD REFUSED: {what} not found in this run\'s logs'); sys.exit(2)
    return m
w6 = rd('wit_6d_wlc.out'); mv = rd('wit_meshvol.out'); tk = rd('take/take.log')
v = need(re.search(r'§6D_WLC_VERDICT (\w+) lines_judged=(\d+) buildings=(\S+) contract_fail=(\d+) extra_fail=(\d+)', w6), 'the W-6D-WLC verdict')
if v.group(1) != 'PASS': print(f'§LAST_CARD REFUSED: W-6D-WLC verdict is {v.group(1)}'); sys.exit(2)
packc = len(re.findall(r'PASS P\d\w? ', w6)); ctl = len(re.findall(r'PASS (C\d|redControl)', w6))
m2 = need(re.search(r'W-NLP-MESHVOL (\w+) (\d+)/(\d+)', mv), 'the W-NLP-MESHVOL verdict')
if m2.group(1) != 'PASS': print('§LAST_CARD REFUSED: W-NLP-MESHVOL not PASS'); sys.exit(2)
rq = need(re.search(r'§FILM_REQUESTS outside=(\d+) local=(\d+)', tk), 'the take request count')
if rq.group(1) != '0': print(f'§LAST_CARD REFUSED: {rq.group(1)} outside requests in the take'); sys.exit(2)
ref = need(re.search(r'§FILM_COST refuse_ms=(\d+)', tk), 'refuse_ms'); lc = need(re.search(r'§FILM_COST load_and_compute_ms=(\d+)', tk), 'load_and_compute_ms')
dn = need(re.search(r'§6D_WLC_DONE .*?total_A_to_C_kgco2e=([\d.]+) .*?lines=(\d+) geometries=(\d+) ms=(\d+)', tk), 'the page §6D_WLC_DONE line')
ex = need(re.search(r'§FILM_EXPORT file=(\S+) bytes=(\d+)', tk), 'the export')
hp = re.search(r'§FILM_COST heap_mb_after=(\d+)', tk)
nb = len(v.group(3).split(','))
card = {'sections': [
  ['PRIOR ART · what this learned from (sources read)', [
    'ÖKOBAUDAT (BMWSB / BBSR): Manual v2.1 §3.4.2 terms of use, and the CSV export 2024-III (4,326 datasets, GWP per life-cycle module)',
    'iDempiere Translation.importTrl (Translation.java:148-180): a separate pack the user loads, imported into a table and counted',
    'EN 15978 stage structure (A1-A3, A4-A5, B1-B7, C1-C4, D) via DIN\'s published table of contents; the standard itself not read',
    'EU dates (2028 over 1,000 m², 2030 all new buildings) via the European Commission\'s EPBD page; the Directive text not read']],
  ['CREDENTIALS · read from this build\'s logs', [
    f'W-6D-WLC {v.group(1)}: {int(v.group(2)):,} lines on {nb} buildings recomputed independently; pack controls {packc} PASS; failure controls {ctl} caught',
    f'W-NLP-MESHVOL {m2.group(1)} {m2.group(2)}/{m2.group(3)} (the mesh volume) · this take: outside requests {rq.group(1)}, local {rq.group(2)}',
    'bim-ootb PR #3895 (on trial, not merged) · BIMCompiler PR #1768 (spec: prompts/EU_COMPLIANCE_STATEMENTS.md §5.2-§5.4)']],
  ['COSTS · measured in this take (Duplex, headless, CPU)', [
    f'changed pack refused in {ref.group(1)} ms · official pack checked + 6D computed in {lc.group(1)} ms (compute alone {dn.group(4)} ms, {int(dn.group(2)):,} lines, {dn.group(3)} meshes)'
    + (f' · page heap after {hp.group(1)} MB' if hp and hp.group(1) != 'null' else ''),
    f'export {ex.group(1)} = {int(ex.group(2)):,} bytes']],
  ['LICENCE · DATA · VOICES', [
    'MIT · github.com/red1oon/bim-ootb · contact red1org@gmail.com · User guide: not yet written (the feature is on trial)',
    'Carbon factors: ÖKOBAUDAT 2024-III, BMWSB / BBSR, www.oekobaudat.de, used unmodified; BMWSB/BBSR accept no liability for the data',
    'Narrator voice: Kokoro, synthetic, made on this computer · the opening and closing speaker is the project\'s author']],
]}
json.dump(card, open(os.path.join(W, 'last_card.json'), 'w'), ensure_ascii=False, indent=1)
print(f'§LAST_CARD written sections={len(card["sections"])} W-6D-WLC={v.group(1)} lines={v.group(2)} meshvol={m2.group(2)}/{m2.group(3)} outside={rq.group(1)}')
