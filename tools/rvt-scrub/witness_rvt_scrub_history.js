#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-SCRUB-HISTORY. SCOPE: prompts/RVT_SCRUBBER.md §SCRUB-3. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: can RvtIO, unchanged, write a copy of a .rvt with its small streams blanked, and is the copy still the same model to two readers?
//   H1 NAMES   — the user names of the save history are in 0 streams of the copy.        control: the source holds them.
//   H2 RVTIO   — RvtIO re-reads the copy: save-as --check supported, the same number of elements.
//   H3 RVT-RS  — rvt-elements gives the same elements for the copy as for the source.    RED: one element's Mark changed → not the same.
//   H4 REST    — one stream differs from the source, the other streams are byte-equal.
//   H5 BLOCKED — RvtIO's public writer refuses the other small streams: that part of the scrub is blocked, and the leak check still says FAIL on the copy.
// NOT PROVEN HERE: that Revit opens the copy. Public files only. usage: node tools/rvt-scrub/witness_rvt_scrub_history.js > log 2>&1
// env: RVT_FILE, RVTIO, RVTMOVE (built from tools/rvt-vault/rvtmove), RVT_ELEMENTS (rvt-rs's rvt-elements)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), crypto = require('crypto');
const H = os.homedir(), B = path.join(H, '.cache/rvt_bridge');
const SRC = process.env.RVT_FILE || path.join(B, 'public/magnetar/2024_Core_Interior.rvt');
const RVTIO = process.env.RVTIO || path.join(B, 'src/RvtIO/src/RvtIO.Cli/bin/Release/net8.0/RvtIO.Cli');
const SCRUB = process.env.RVTMOVE || path.join(B, 'rvtmove-bin4/rvtmove');
const ELEMENTS = process.env.RVT_ELEMENTS || path.join(B, 'src/rvt-rs/target/release/rvt-elements');
const say = s => console.log(s);
let fail = 0, judged = 0;
const check = (id, issue, ok, d) => { judged++; if (!ok) fail++; say(`${ok ? 'PASS' : 'FAIL'} ${id} | ${issue} | ${d}`); };
const missing = [SRC, RVTIO, SCRUB, ELEMENTS].filter(f => !fs.existsSync(f));
if (missing.length) { say(`§W_RVT_SCRUB_HISTORY_VERDICT INCONCLUSIVE reason=missing_inputs n=${missing.length} first=${path.basename(missing[0])}`); process.exit(2); }
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'w_scrub_h_')), at = n => path.join(T, n);
const env = Object.assign({}, process.env, { DOTNET_ROOT: process.env.DOTNET_ROOT || path.join(H, '.dotnet'), DOTNET_EnableDiagnostics: '0', DOTNET_CLI_TELEMETRY_OPTOUT: '1' });
const run = (cmd, args) => { const r = cp.spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 30, env, cwd: T }); return { rc: r.status, stdout: r.stdout || '', out: (r.stdout || '') + (r.stderr || '') }; };
const py = (f, args) => run('python3', ['-I', path.join(__dirname, f)].concat(args));
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const HASHES = "import sys,olefile,hashlib,json\no=olefile.OleFileIO(sys.argv[1])\nprint(json.dumps({'/'.join(n):hashlib.sha256(o.openstream(n).read()).hexdigest() for n in o.listdir()}))";
const streams = f => JSON.parse(run('python3', ['-I', '-c', HASHES, f]).stdout);
const ioCount = f => { const r = run(RVTIO, [f, at('x.json')]); fs.rmSync(at('x.json'), { force: true }); return +(/Output: (\d+) elements/.exec(r.out) || [])[1] || 0; };
const rsRead = f => { const r = run(ELEMENTS, [f]); let n = 0; try { const j = JSON.parse(r.stdout); n = (Array.isArray(j) ? j : j.elements || []).length; } catch (e) { /* n stays 0 */ } return { n, sha: sha(r.stdout.split(f).join('')) }; };
try {
  fs.copyFileSync(SRC, at('src.rvt'));
  const s = py('scrub_history.py', [at('src.rvt'), at('copy.rvt'), '--rvtmove', SCRUB]); say(s.out.trim());
  if (!fs.existsSync(at('copy.rvt'))) throw new Error('no copy was written');
  // H1: the names come from the source's own table, by the leak check
  py('leak_check.py', [at('src.rvt'), '--values', at('v'), '--label', 'source']);
  const names = [...new Set(fs.readFileSync(at('v'), 'utf8').split('\n').filter(l => /^field\tGlobal\/DocumentIncrementTable/.test(l)).map(l => l.split('\t')[3]))];
  fs.writeFileSync(at('names'), names.join('\n') + '\n');
  const hits = f => { const r = py('leak_check.py', [f, '--words', at('names'), '--no-harvest', '--label', path.basename(f, '.rvt')]); return { n: +((/word_listed:(\d+)/.exec(r.out) || [])[1] || 0), line: r.out.split('\n').find(l => l.startsWith('§SCRUB_VERDICT')) || '', read: (/streams_read=(\d+\/\d+)/.exec(r.out) || [])[1] }; };
  const h0 = hits(at('src.rvt')), h1 = hits(at('copy.rvt')); say(h0.line); say(h1.line);
  check('H1', 'the names of the save history are gone from every stream', names.length > 0 && h0.n > 0 && h1.n === 0 && /^(\d+)\/\1$/.test(h1.read || ''), `names=${names.length} hits_before=${h0.n} hits_after=${h1.n} streams_read=${h1.read}`);
  const c = run(RVTIO, ['save-as', at('copy.rvt'), '--check']), n0 = ioCount(at('src.rvt')), n1 = ioCount(at('copy.rvt'));
  check('H2', 'RvtIO reads the copy and could write it again', (c.out.match(/: supported/g) || []).length === 3 && n0 > 0 && n0 === n1, `operations_supported=${(c.out.match(/: supported/g) || []).length}/3 elements=${n1}/${n0}`);
  const r0 = rsRead(at('src.rvt')), r1 = rsRead(at('copy.rvt'));
  run(RVTIO, ['set-parameter', at('src.rvt'), at('mark.rvt'), '20898', 'ALL_MODEL_MARK', 'X-99']); const r2 = fs.existsSync(at('mark.rvt')) ? rsRead(at('mark.rvt')) : { n: 0, sha: r0.sha };
  check('H3', 'rvt-rs reads the same elements', r0.n > 0 && r0.n === r1.n && r0.sha === r1.sha, `elements=${r1.n}/${r0.n} same_output=${r0.sha === r1.sha}`);
  check('H3-RED', 'the comparison sees one changed Mark', r2.n > 0 && r2.sha !== r0.sha, `same_output=${r2.sha === r0.sha}`);
  const a = streams(at('src.rvt')), b = streams(at('copy.rvt')), diff = Object.keys(a).filter(k => a[k] !== b[k]);
  check('H4', 'only the save history changed', Object.keys(a).length === Object.keys(b).length && diff.join() === 'Global/DocumentIncrementTable', `streams=${Object.keys(b).length}/${Object.keys(a).length} changed=${diff.join()}`);
  fs.writeFileSync(at('one'), 'x');
  const refused = n => { fs.writeFileSync(at('spec'), JSON.stringify({ edits: [], streams: [{ path: n, payloadFile: at('one') }] })); return /RvtWriteRefusedException: .*is not a supported single-member paged stream/.test(run(SCRUB, [at('src.rvt'), at('no.rvt'), at('spec')]).out) ? 'refused' : 'other'; };
  const blocked = ['BasicFileInfo', 'TransmissionData', 'RevitPreview4.0', 'PartAtom', 'ProjectInformation'].map(n => [n, refused(n)]);
  check('H5', "RvtIO's public writer refuses the other small streams", blocked.every(x => x[1] === 'refused') && !fs.existsSync(at('no.rvt')), blocked.map(x => x.join(':')).join(' '));
  say(`§SCRUB_L1 blanked=1 blocked=${blocked.length} leak_check_on_copy=${(/VERDICT (\w+)/.exec(h1.line) || [])[1]} bytes=${fs.statSync(at('copy.rvt')).size}/${fs.statSync(SRC).size} revit_open=NOT_DONE`);
} catch (e) { say('FAIL run | the witness ran to its end | ' + e.message); fail++; }
finally { fs.rmSync(T, { recursive: true, force: true }); }
say(`§W_RVT_SCRUB_HISTORY_VERDICT ${fail ? 'FAIL' : 'PASS'} judged=${judged} failed=${fail} l1_scrub=BLOCKED`);
process.exitCode = fail ? 1 : 0;
