#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-SCRUB-LEAK. SCOPE: prompts/RVT_SCRUBBER.md §SCRUB-1. Read the log after EVERY run; exit 0 is not evidence.
// ISSUE IT EXPOSES: can tools/rvt-scrub/leak_check.py be trusted to say what is left in a .rvt: does it find a planted name where it was planted,
// does it name a stream it could not read, and does it give PASS only to a file with nothing in it?
//   L1 FIELDS   — on the public sample its BasicFileInfo / TransmissionData values equal RvtIO's own `info`; every gzip member's CRC matches.
//   L2 CLEAN    — a word that is not in the sample gives 0 hits (the control of L3 and L4).
//   L3 RED      — the same word planted in BasicFileInfo → FAIL, BasicFileInfo named.
//   L4 RED      — the same word written into an element by RvtIO set-parameter → FAIL, a Partitions/<n> named (the text is inside gzip).
//   L5 RED      — a copy with damaged bytes in a compressed stream → that stream named as not read.
//   L6 VERDICT  — a small file made clean → PASS; the same with one damaged stream → INCONCLUSIVE; the same with one path back → FAIL.
//   L7 PRIVATE  — the log holds none of the values the check wrote to --values.
//   L8 COST     — peak memory under 64 MB on the 33 MB sample.
// Public files only. usage: node tools/rvt-scrub/witness_rvt_scrub_leak.js > log 2>&1
// env: RVT_FILE (the public sample), RVTIO (RvtIO.Cli), RVT_WRITE and RVT_FIXTURE (rvt-rs's rvt-write and its MIT/Apache tier-1 fixture)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), zlib = require('zlib');
const H = os.homedir(), B = path.join(H, '.cache/rvt_bridge');
const SRC = process.env.RVT_FILE || path.join(B, 'public/magnetar/2024_Core_Interior.rvt');
const RVTIO = process.env.RVTIO || path.join(B, 'src/RvtIO/src/RvtIO.Cli/bin/Release/net8.0/RvtIO.Cli');
const RVT_WRITE = process.env.RVT_WRITE || path.join(B, 'src/rvt-rs/target/release/rvt-write');
const FIXTURE = process.env.RVT_FIXTURE || path.join(B, 'src/rvt-rs/corpus/tier1/architectural-2024/architectural-2024.rvt');
const TOOL = path.join(__dirname, 'leak_check.py'), WORD = 'Quillfeather Oak';
const say = s => console.log(s);
let fail = 0, judged = 0;
const check = (id, issue, ok, d) => { judged++; if (!ok) fail++; say(`${ok ? 'PASS' : 'FAIL'} ${id} | ${issue} | ${d}`); };
const missing = [SRC, RVTIO, RVT_WRITE, FIXTURE].filter(f => !fs.existsSync(f));
if (missing.length) { say(`§W_RVT_SCRUB_LEAK_VERDICT INCONCLUSIVE reason=missing_inputs n=${missing.length} first=${path.basename(missing[0])}`); process.exit(2); }
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'w_scrub_')), at = n => path.join(T, n);
const env = Object.assign({}, process.env, { DOTNET_ROOT: process.env.DOTNET_ROOT || path.join(H, '.dotnet'), DOTNET_EnableDiagnostics: '0', DOTNET_CLI_TELEMETRY_OPTOUT: '1' });
const run = (cmd, args) => { const r = cp.spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, env }); return { rc: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
fs.writeFileSync(at('words.txt'), WORD + '\n');
const leak = (file, label, extra) => { const r = run('python3', ['-I', TOOL, file, '--words', at('words.txt'), '--values', at(label + '.values'), '--label', label].concat(extra || [])); r.verdict = (/§SCRUB_VERDICT (\w+)/.exec(r.out) || [])[1] || 'NONE'; r.line = r.out.split('\n').find(l => l.startsWith('§SCRUB_VERDICT')) || r.out.slice(-300); return r; };
const listed = r => +((/word_listed:(\d+)/.exec(r.line) || [])[1] || 0);
const streamsOfWord = r => { const l = r.out.split('\n').filter(x => /^§SCRUB_WORD .*origin=list/.test(x)); return l.map(x => /streams=(.*)$/.exec(x)[1]).join(','); };
const blindOf = r => (/what=(.*)$/m.exec(r.out) || [])[1] || '';
try {
  const base = leak(SRC, 'sample');
  say(base.out.split('\n').filter(l => /FIELD|KIND|BLIND|COST|VERDICT/.test(l)).join('\n'));
  // L1
  const info = JSON.parse(run(RVTIO, ['info', SRC, '--json']).out);
  const vals = Object.fromEntries(fs.readFileSync(at('sample.values'), 'utf8').split('\n').filter(l => l.startsWith('field\tBasicFileInfo\t')).map(l => l.split('\t').slice(2)));
  const pairs = [['Last Save Path', 'lastSavePath'], ['Unique Document GUID', 'uniqueDocumentGuid'], ['Unique Document Increments', 'uniqueDocumentIncrements'], ['Worksharing', 'worksharing'], ['Format', 'revitVersion'], ['Locale when saved', 'savedLocale']];
  const row = Array.isArray(info) ? info[0] : info, same = pairs.filter(([a, b]) => row[b] != null && String(row[b]).toLowerCase() === String(vals[a]).toLowerCase());
  const refs = +(/TransmissionData refs=(\d+)/.exec(base.out) || [])[1], nStreams = +(/§SCRUB_OPEN .*streams=(\d+)/.exec(base.out) || [])[1];
  check('L1a', 'the fields equal RvtIO info', same.length === pairs.length && refs === row.externalReferenceCount && nStreams === row.streamCount, `fields_equal=${same.length}/${pairs.length} refs=${refs}/${row.externalReferenceCount} streams=${nStreams}/${row.streamCount}`);
  const st = base.out.split('\n').filter(l => /^§SCRUB_STREAM/.test(l) && /members=/.test(l)), sum = k => st.reduce((n, l) => n + +(new RegExp(`\\b${k}=(\\d+)`).exec(l) || [0, 0])[1], 0);
  check('L1b', 'every gzip member was inflated and its CRC matches', sum('members') > 100 && sum('members') === sum('crc_ok') && st.every(l => /read=yes$/.test(l)), `members=${sum('members')} crc_ok=${sum('crc_ok')} streams=${st.length}`);
  check('L2', 'the planted word is not in the untouched sample', base.verdict === 'FAIL' && listed(base) === 0, `hits=${listed(base)}`);
  // L3
  const b = fs.readFileSync(SRC), old = Buffer.from('RevitApplication', 'utf16le'), i = b.indexOf(old);
  if (i < 0 || old.length !== Buffer.from(WORD, 'utf16le').length) throw new Error('no place to plant the word');
  const p = Buffer.from(b); Buffer.from(WORD, 'utf16le').copy(p, i); fs.writeFileSync(at('planted.rvt'), p);
  const r3 = leak(at('planted.rvt'), 'planted_in_header'); say(r3.line);
  check('L3', 'RED: a name planted in BasicFileInfo is found there', r3.verdict === 'FAIL' && listed(r3) === 1 && streamsOfWord(r3) === 'BasicFileInfo:1', `verdict=${r3.verdict} hits=${listed(r3)} streams=${streamsOfWord(r3)}`);
  // L4: the output lies beside a copy of the source (RvtIO checks external references when the folder changes)
  fs.copyFileSync(SRC, at('src.rvt'));
  const w = run(RVTIO, ['set-parameter', at('src.rvt'), at('mark.rvt'), '20898', 'ALL_MODEL_MARK', WORD]);
  const r4 = fs.existsSync(at('mark.rvt')) ? leak(at('mark.rvt'), 'planted_in_element') : { verdict: 'NOT_WRITTEN', out: w.out, line: w.out.slice(-200) }; say(r4.line);
  check('L4', 'RED: a name written into an element is found inside the compressed partition', r4.verdict === 'FAIL' && listed(r4) >= 1 && /^Partitions\/\d+:/.test(streamsOfWord(r4)), `verdict=${r4.verdict} hits=${listed(r4)} streams=${streamsOfWord(r4)}`);
  // L5
  const d = Buffer.from(b), mid = Math.floor(b.length * 0.6); for (let k = 0; k < 64; k++) d[mid + k] ^= 0xff; fs.writeFileSync(at('damaged.rvt'), d);
  const r5 = leak(at('damaged.rvt'), 'damaged');
  check('L5', 'RED: a damaged stream is named as not read', !/Partitions/.test(blindOf(base)) && /Partitions\/\d+: \d+ gzip/.test(blindOf(r5)), `blind=${blindOf(r5)}`);
  // L6: rvt-rs's writer puts clean content into its own 20 KB fixture; the site reader is a stub, so L6 tests the verdict rule, not the site
  const wide = s => Buffer.from(s, 'utf16le'), gz = Buffer.from(zlib.gzipSync(Buffer.from('nothing here'))), pre = Buffer.concat([Buffer.alloc(8), gz]);
  const xml = '<?xml version="1.0"?><TransmissionData isTransmitted="false" userData="" version="4"></TransmissionData>';
  const clean = { BasicFileInfo: wide('\r\nWorksharing: Not enabled\r\nUsername: \r\nFormat: 2024\r\nLast Save Path: \r\nAuthor: Autodesk Revit\r\n'), TransmissionData: Buffer.concat([Buffer.from([xml.length, 0, 0, 0]), wide(xml)]), PartAtom: Buffer.from('<entry></entry>'), 'RevitPreview4.0': Buffer.from('no picture'), Contents: Buffer.from('empty') };
  for (const n of ['ContentDocuments', 'DocumentIncrementTable', 'ElemTable', 'History', 'Latest', 'PartitionTable']) clean['Global/' + n] = pre;
  clean['Formats/Latest'] = gz; clean['Partitions/67'] = pre;
  fs.writeFileSync(at('site.sh'), '#!/bin/sh\necho "latitude: 0"\n', { mode: 0o755 });
  const make = (name, over) => { const all = Object.assign({}, clean, over); fs.writeFileSync(at(name + '.json'), JSON.stringify({ patches: Object.entries(all).map(([s, v]) => ({ stream_name: s, new_decompressed_base64: v.toString('base64'), framing: 'Verbatim' })) })); const r = run(RVT_WRITE, ['--src', FIXTURE, '--dst', at(name + '.rvt'), '--patches', at(name + '.json')]); if (!fs.existsSync(at(name + '.rvt'))) { say('rvt-write: ' + r.out.slice(0, 400)); return { verdict: 'NOT_WRITTEN', line: '' }; } const l = leak(at(name + '.rvt'), name, ['--rvt-info', at('site.sh')]); say(l.line); if (process.env.VERBOSE) say(l.out); return l; };
  const cut = Buffer.concat([Buffer.alloc(8), Buffer.from([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 0x0b]), Buffer.alloc(40, 0xff)]);
  const ok6 = make('clean', {}), inc = make('clean_one_unread', { 'Global/Latest': cut }), bad = make('clean_one_path', { 'Global/Latest': Buffer.concat([Buffer.alloc(8), zlib.gzipSync(wide('xx C:\\Work\\Client\\model.rvt '))]) });
  check('L6a', 'a file with nothing in it gets PASS', ok6.verdict === 'PASS', ok6.verdict);
  check('L6b', 'RED: the same file with one unreadable stream gets INCONCLUSIVE and names it', inc.verdict === 'INCONCLUSIVE' && /Global\/Latest/.test(blindOf(inc)), `${inc.verdict} blind=${inc.out ? blindOf(inc) : '-'}`);
  check('L6c', 'RED: the same file with one path inside a compressed stream gets FAIL', bad.verdict === 'FAIL' && /found=text_drive:1 /.test(bad.line), bad.verdict);
  // L7
  const secret = new Set(fs.readFileSync(at('sample.values'), 'utf8').split('\n').slice(1).map(l => l.split('\t').pop()).filter(v => v && v.length >= 8));
  const label = 'sample', shown = [...secret].filter(v => base.out.split(label).join('').includes(v) && !['Autodesk Revit', 'Not enabled'].includes(v));
  check('L7', 'no value reaches the log', secret.size > 20 && shown.length === 0, `values=${secret.size} in_log=${shown.length}`);
  const peak = +(/peak_mb=(\d+)/.exec(base.out) || [])[1];
  check('L8', 'it streams', peak > 0 && peak < 64, `peak_mb=${peak} file_mb=${Math.round(b.length / 1e6)}`);
} catch (e) { say('FAIL run | the witness ran to its end | ' + e.message); fail++; }
finally { fs.rmSync(T, { recursive: true, force: true }); }
say(`§W_RVT_SCRUB_LEAK_VERDICT ${fail ? 'FAIL' : judged ? 'PASS' : 'INCONCLUSIVE'} judged=${judged} failed=${fail}`);
process.exitCode = fail ? 1 : 0;
