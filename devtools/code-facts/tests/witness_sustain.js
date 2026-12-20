#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-SUSTAIN (bim-compiler prompts/JASAD_ROADMAP.md J1). Read the log after every run: exit code is not evidence.
// Verdict line: §SUSTAIN_W numbers= measured= same_as_hand= planted= red= shallow= verdict=PASS|FAIL|INCONCLUSIVE.
// ISSUE THIS PROVES OR DISPROVES: "a SUSTAIN number counts the wrong population (tests, vendored copies, docs files), or a pair rule that needs
//   only one file's half, or prints 0 where it measured nothing (a shallow clone)".
// PROVES: devtools/code-facts/sustain.js J1, devtools/code-facts/code-facts.js sustain
// POPULATION: the seven numbers on THIS tree, plus a planted temp repo whose answers are known by construction.
// Independent side: shell pipelines written apart from sustain.js (git ls-files | wc -l, sha256sum, git log | awk | sort | uniq -c).
// RED CONTROLS: a file count that keeps tests/ · a pair rule that needs only ONE file's half: on the planted repo each gives a wrong answer and
//   the judge refuses it.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), SU = require(path.join(__dirname, '..', 'sustain.js'));
const say = l => console.log(l), sh = (cmd, cwd) => cp.execSync(cmd, { cwd: cwd || ROOT, encoding: 'utf8', shell: '/bin/bash', maxBuffer: 1 << 29 }).trim();
let shallowRepo = false; try { shallowRepo = sh('git rev-parse --is-shallow-repository') === 'true'; } catch (e) { /* */ }
if (shallowRepo) { say('§SUSTAIN_W verdict=INCONCLUSIVE (this checkout is shallow: no 90 days of history to judge; run it in a full clone)'); process.exit(1); }
// ── the hand side on the real tree ──
const VEND = `git ls-files | grep -E '(^|/)(lib|sqljs|pdfwriter)/' | grep -v -E '(^|/)(node_modules|sandbox)/' | grep -v -i -E '(^|/)(README|LICENSE|NOTICE)[^/]*$|\\.(md|txt)$'`;
const KEY = `sed -E 's#.*(^|/)(lib|sqljs|pdfwriter)/##; s#^[^/]*-[0-9]+(\\.[0-9]+)*/##'`;
const topVend = sh(`${VEND} | ${KEY} | grep -v / | sort -u`).split('\n').filter(Boolean);
fs.writeFileSync(path.join(os.tmpdir(), 'sustain_topvend.txt'), topVend.join('\n') + '\n');
const OWN = `git ls-files 'viewer/*.js' 'modeller/*.js' 'erp/*.js' 'common/*.js' 'capex/*.js' | grep -v -E '(^|/)(tests|lib)/' | grep -v -E '\\.min\\.js$' | awk -F/ 'NR==FNR{v[$0]=1;next} !($NF in v)' ${path.join(os.tmpdir(), 'sustain_topvend.txt')} -`;
const ownLines = sh(`${OWN} | tr '\\n' '\\0' | xargs -0 wc -l | grep -v ' total$' | awk '{print $1}'`).split('\n').map(Number);
const LOG = `git log origin/main --no-merges --name-only --format=@@%H --since=2026-09-21 --until=2026-12-20T23:59:59`;
const hand = {
  own_files_over_2000_lines: ownLines.filter(n => n > 2000).length,
  longest_own_file_lines: Math.max(...ownLines),
  vendored_names_with_two_versions: +sh(`${VEND} | while read f; do k=$(echo "$f" | ${KEY}); s=$(sha256sum "$f" | cut -c1-64); echo "$k $s"; done | sort -u | awk '{c[$1]++} END{n=0; for(k in c) if(c[k]>1) n++; print n}'`),
  vendored_duplicate_bytes: +sh(`${VEND} | while read f; do k=$(echo "$f" | ${KEY}); s=$(sha256sum "$f" | cut -c1-64); b=$(stat -c %s "$f"); echo "$k $s $b"; done | awk '{n[$1]++; h[$1" "$2]=1; b[$1]=$3} END{t=0; for(k in n){d=0; for(x in h){split(x,p," "); if(p[1]==k) d++} if(n[k]>1 && d==1) t+=b[k]*(n[k]-1)} print t}'`),
  cochanged_pairs: +sh(`${OWN} | grep -v -E '(^|/)sw\\.js$' > ${path.join(os.tmpdir(), 'sustain_own.txt')}; ${LOG} | awk 'NR==FNR{o[$0]=1;next} /^@@/{if(n>0&&n<=30){for(i=1;i<=n;i++){c[f[i]]++; for(j=1;j<=n;j++) if(f[i]<f[j]) p[f[i]" "f[j]]++}} n=0; delete s; next} ($0 in o)&&!($0 in s){s[$0]=1; f[++n]=$0} END{if(n>0&&n<=30){for(i=1;i<=n;i++){c[f[i]]++; for(j=1;j<=n;j++) if(f[i]<f[j]) p[f[i]" "f[j]]++}} k=0; for(x in p){split(x,q," "); if(p[x]>=5 && p[x]>c[q[1]]/2 && p[x]>c[q[2]]/2) k++} print k}' ${path.join(os.tmpdir(), 'sustain_own.txt')} -`),
  files_per_commit_p90: +sh(`${LOG} | awk '/^@@/{if(started) print n; n=0; started=1; next} NF{n++} END{print n}' | sort -n | awk '{a[NR]=$1} END{i=int(0.9*NR); if(i<0.9*NR) i++; print a[i]}'`),
  sw_commit_share_pct: +sh(`${LOG} | awk '/^@@/{if(started){t++; if(sw) s++} sw=0; started=1; next} /(^|\\/)sw\\.js$/{sw=1} END{t++; if(sw) s++; printf "%d", (100*s/t)+0.5}'`),
};
const ours = {}; for (const [k, f] of Object.entries(SU.NUMBERS)) ours[k] = f(ROOT, { to: '2026-12-20' }).value;
let same = 0;
for (const k of Object.keys(SU.NUMBERS)) { const ok = ours[k] === hand[k]; if (ok) same++; say(`  ${ok ? 'PASS' : 'FAIL'} ${k}: sustain.js=${ours[k]} hand=${hand[k]}`); }
// ── the planted repo: answers known by construction ──
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sustain-')), G = c => sh(c, tmp);
G('git init -q && git config user.email w@x && git config user.name w && git config commit.gpgsign false');
const w = (f, t) => { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), t); };
w('viewer/big.js', 'x\n'.repeat(2001)); w('viewer/tests/long.js', 'x\n'.repeat(2001)); w('viewer/lib/x.js', 'one\n'); w('modeller/lib/x.js', 'one!\n');
w('viewer/lib/README.md', 'a\n'); w('modeller/lib/README.md', 'b\n');
G('git add -A && git commit -q -m base');
for (let i = 0; i < 5; i++) { w('viewer/a.js', 'a' + i + '\n'); w('viewer/b.js', 'b' + i + '\n'); w('viewer/c.js', 'c' + i + '\n'); G('git add -A && git commit -q -m pair' + i); }
w('viewer/a.js', 'a-solo\n'); G('git add -A && git commit -q -m solo');   // a: 6 commits, b: 5, c: 5 ... c gets 7 more on its own so c+a / c+b need only ONE half
for (let i = 0; i < 7; i++) { w('viewer/c.js', 'c-solo' + i + '\n'); G('git add -A && git commit -q -m csolo' + i); }
const P = {}; for (const [k, f] of Object.entries(SU.NUMBERS)) P[k] = f(tmp).value;
const pOk = [P.own_files_over_2000_lines === 1, P.vendored_names_with_two_versions === 1, P.cochanged_pairs === 1];
say(`  ${pOk.every(Boolean) ? 'PASS' : 'FAIL'} planted: a 2,001-line file (and one in tests/) → over_2000=${P.own_files_over_2000_lines} (want 1) · lib/x.js in two versions (READMEs differ too) → ${P.vendored_names_with_two_versions} (want 1) · a+b together 5 of 6 / 5, c 12 commits → pairs=${P.cochanged_pairs} (want 1)`);
// ── red controls: the same judge on two wrong rules ──
const redCount = SU.tracked(tmp).filter(f => /^viewer\/.*\.js$/.test(f) && !/(?:^|\/)lib\//.test(f)).filter(f => fs.readFileSync(path.join(tmp, f), 'utf8').split('\n').length > 2001).length;   // keeps tests/
const oneHalf = (() => { const log = sh("git log --no-merges --name-only --format=@@%H", tmp).split('@@').slice(1).map(c => c.split('\n').slice(1).filter(Boolean)), n = {}, co = {};
  for (const c of log) { const u = c.filter(f => /^viewer\/[abc]\.js$/.test(f)).sort(); u.forEach(f => n[f] = (n[f] || 0) + 1); for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) co[u[i] + '|' + u[j]] = (co[u[i] + '|' + u[j]] || 0) + 1; }
  return Object.entries(co).filter(([k, c]) => { const [a, b] = k.split('|'); return c >= 5 && (c > n[a] / 2 || c > n[b] / 2); }).length; })();
const red = [redCount !== 1, oneHalf !== 1];
say(`  ${red.every(Boolean) ? 'PASS' : 'FAIL'} red: a count that keeps tests/ says ${redCount} (want 1, refused) · a pair rule needing one half says ${oneHalf} (want 1, refused)`);
// ── a shallow clone: NOT MEASURED, never 0 ──
const sc = path.join(tmp, 'shallow'); sh(`git clone -q --depth 1 file://${tmp} ${sc}`, os.tmpdir());
const sv = SU.NUMBERS.cochanged_pairs(sc), shallowOk = sv.value === null && /shallow/.test(sv.why || '');
say(`  ${shallowOk ? 'PASS' : 'FAIL'} a shallow clone: cochanged_pairs value=${sv.value} why="${sv.why}"`);
fs.rmSync(tmp, { recursive: true, force: true });
const n = Object.keys(SU.NUMBERS).length, verdict = same === n && pOk.every(Boolean) && red.every(Boolean) && shallowOk ? 'PASS' : 'FAIL';
say(`§SUSTAIN_W numbers=${n} measured=${Object.values(ours).filter(v => v != null).length} same_as_hand=${same}/${n} planted=${pOk.filter(Boolean).length}/3 red=${red.filter(Boolean).length}/2 shallow=${shallowOk ? 'Y' : 'N'} verdict=${verdict}`);
process.exitCode = verdict === 'PASS' ? 0 : 1;
