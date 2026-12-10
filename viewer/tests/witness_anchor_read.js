#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — WITNESS W-ANCHOR-READ (prompts/NLP_GUIDED_CATEGORIES.md "SITE STREAM build" item 2: the ONE reader + the ONE entry). READ viewer/tests/witness_anchor_read.log after every run.
// ISSUE THIS PROVES OR DISPROVES: there were two camera QR loops (wh_walk.js, task_mission.js) and no NFC; "any reader is a scanner" (QR SIGNPOST rule 6) needs ONE reader whose ids reach the walk that is open
//   the same way whatever read them, and never act on what a label says beyond its id.
// SCOPE: the REAL viewer/anchor_read.js in a node vm; the browser APIs (BarcodeDetector, getUserMedia, NDEFReader, rAF) are recording stubs; the consumers (WHWalk.scanInput, A.missionAnchor) are recorders —
//   what THEY do with an id is judged by W-QR-ANCHOR-PICK / W-PICK-TALK / W-TASK-MISSION, not here.
//   (A2 also: walk there is the third consumer, after pick and mission — item 3a)
//   A1 one id fed via qr (camera), nfc, rfid -> the consumer got the SAME id three times, via as read · A2 the order: pick walk open -> scanInput only; pick closed + a mission task -> missionAnchor only; neither -> none
//   A3 no NDEFReader -> nfc() == null and the unsupported line logged ONCE over three calls · A4 an NDEF message [url, text] -> onId(text,'nfc') once; the URL record is not passed on and nothing navigates
//   A5 the camera loop: onId returning true stops the loop and every track is stopped · A6 a simulated reader's read carries simulated=true in the §ANCHOR_IN line · A7 hostile payloads at the entry
//   (https URL, javascript:, <script>, 10 kB) -> handed to the consumer as an opaque string only: 0 navigation, 0 DOM writes by the reader.
//   A8 (GLASSES GO LIVE, 2026-12-10) glasses registered NOT live + the REAL viewer/hud_cue.js goLive: a label the consumer (WHAT'S HERE) takes -> live ONCE, `§HUD_DEVICE live why=label-qr`; a label it refuses -> still not live
//      (before the fix only walk there's ready-yes made the glasses live: a label read never did).
// MUTANTS (each must FAIL its check): nfcAsUrl -> A4 · orderSwap -> A2 · rfidReal -> A6 · camNoStop -> A5 · liveOnAnyRead (live before the consumer decides) -> A8.
// RUN: node viewer/tests/witness_anchor_read.js   VERDICT: §W-ANCHOR-READ checks=<n> fail=<n> red=<k>/5 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'anchor_read.js'), 'utf8'), LOG = path.join(__dirname, 'witness_anchor_read.log'), out = [];
const S = m => { out.push(m); console.log(m); };
const tick = () => new Promise(r => setImmediate(r));
async function settle(n) { for (let i = 0; i < (n || 20); i++) await tick(); }

function mutate(src, mut) {
  const swap = (a, b) => { if (src.indexOf(a) < 0) throw new Error('mutant anchor not found: ' + mut); return src.replace(a, b); };
  if (mut === 'nfcAsUrl') return swap("if (!rec || rec.recordType !== 'text' || !rec.data) return null;", "if (!rec || !rec.data) return null;");
  if (mut === 'orderSwap') return swap("if (window.WHWalk && typeof window.WHWalk.isOpen === 'function' && window.WHWalk.isOpen() && window.WHWalk.scanInput) { to = 'pick'; ok = window.WHWalk.scanInput(id, via) === true; }\n      else if (typeof A.missionAnchor === 'function' && A.missionAnchor.active && A.missionAnchor.active()) { to = 'mission'; ok = A.missionAnchor(id, via) === true; }",
    "if (typeof A.missionAnchor === 'function' && A.missionAnchor.active && A.missionAnchor.active()) { to = 'mission'; ok = A.missionAnchor(id, via) === true; }\n      else if (window.WHWalk && typeof window.WHWalk.isOpen === 'function' && window.WHWalk.isOpen() && window.WHWalk.scanInput) { to = 'pick'; ok = window.WHWalk.scanInput(id, via) === true; }");
  if (mut === 'liveOnAnyRead') return swap("if (ok === true && A.hudGoLive) A.hudGoLive('label-' + via);", "if (A.hudGoLive) A.hudGoLive('label-' + via);");
  if (mut === 'rfidReal') return swap("var sim = adapter.simulated === true;", "var sim = false;");
  if (mut === 'camNoStop') return swap("if (codes && codes.length && onId(String(codes[0].rawValue || ''), 'qr') === true) { me.stop(); return; }", "if (codes && codes.length) onId(String(codes[0].rawValue || ''), 'qr');");
  return src;
}

// a fresh browser-ish world per case: every stub records what it was asked to do
function world(mut, opts) {
  opts = opts || {};
  const rec = { logs: [], nav: [], dom: [], tracks: [], scanCalls: [], missionCalls: [], walkCalls: [], detects: 0, rafs: 0, ndef: null };
  const window = {};
  const loc = { set href(v) { rec.nav.push(String(v)); }, get href() { return 'http://local/viewer/viewer.html'; }, assign: v => rec.nav.push(String(v)), replace: v => rec.nav.push(String(v)) };
  window.location = loc; window.open = u => { rec.nav.push('open:' + u); return null; };
  const doc = { createElement: () => { rec.dom.push('createElement'); return {}; }, body: { appendChild: () => rec.dom.push('appendChild'), insertAdjacentHTML: () => rec.dom.push('insertAdjacentHTML') }, write: () => rec.dom.push('write') };
  window.document = doc;
  if (opts.codes) {
    window.BarcodeDetector = function () { this.detect = () => { rec.detects++; const c = opts.codes.shift(); return Promise.resolve(c == null ? [] : [{ rawValue: c }]); }; };
  }
  const navigator = { mediaDevices: opts.codes ? { getUserMedia: () => { const t = { stopped: false, stop() { this.stopped = true; } }; rec.tracks.push(t); return Promise.resolve({ getTracks: () => [t] }); } } : undefined };
  if (opts.ndef) window.NDEFReader = function () { rec.ndef = this; this.scan = () => Promise.resolve(); this.write = () => Promise.resolve(); };
  const sandbox = {
    window, navigator, document: doc, console: { log: m => rec.logs.push(String(m)), warn: m => rec.logs.push(String(m)) }, TextDecoder, AbortController,
    requestAnimationFrame: f => { rec.rafs++; if (rec.rafs < 50) setImmediate(f); return rec.rafs; }, cancelAnimationFrame: () => {}, setTimeout, Promise, String, Object, Array
  };
  sandbox.window.navigator = navigator;
  Object.keys(sandbox).forEach(k => { if (!(k in window)) window[k] = sandbox[k]; });
  vm.createContext(sandbox);
  vm.runInContext(mutate(SRC, mut), sandbox, { filename: 'anchor_read.js' });
  // the consumers: recorders only
  window.WHWalk = { open: !!opts.pickOpen, isOpen() { return this.open; }, scanInput: (id, via) => { rec.scanCalls.push([id, via]); return true; } };
  const A = { missionAnchor: (id, via) => { rec.missionCalls.push([id, via]); return true; } };
  A.missionAnchor.active = () => !!opts.missionTask;
  A.walkThereAnchor = (id, via) => { rec.walkCalls.push([id, via]); return true; }; A.walkThereAnchor.active = () => !!opts.walk;
  if (opts.known) { A.hereAnchor = id => opts.known.indexOf(id) >= 0; A.hudDevice = { name: 'stub glasses', push() {} }; A.hudDeviceLive = false; const HC = require(path.join(__dirname, '..', 'hud_cue.js')); A.hudGoLive = why => HC.goLive(A, why, m => rec.logs.push(String(m))); }
  window.setupAnchorRead(A);
  return { rec, window, A, AR: window.AnchorRead };
}
const textRec = s => ({ recordType: 'text', encoding: 'utf-8', data: Buffer.from(s, 'utf8') });
const urlRec = s => ({ recordType: 'url', data: Buffer.from(s, 'utf8') });

async function run(mut) {
  const R = {};
  // A1: one id, three readers, a pick walk open
  { const W = world(mut, { pickOpen: true, ndef: true });
    W.A.anchorInput('50006', 'qr');
    W.AR.nfc((id, via) => W.A.anchorInput(id, via)); W.rec.ndef.onreading({ message: { records: [textRec('50006')] } });
    W.AR.reader('gate', { simulated: true, start(feed) { this.feed = feed; }, stop() {} }); W.AR._feed('50006', 'rfid', true);
    R.A1 = { calls: W.rec.scanCalls, ok: W.rec.scanCalls.length === 3 && W.rec.scanCalls.every(c => c[0] === '50006') && W.rec.scanCalls.map(c => c[1]).join(',') === 'qr,nfc,rfid' }; }
  // A2: the order
  { const both = world(mut, { pickOpen: true, missionTask: true }); both.A.anchorInput('T1', 'scan');
    const mOnly = world(mut, { pickOpen: false, missionTask: true }); mOnly.A.anchorInput('T1', 'scan');
    const walk = world(mut, { walk: true }); walk.A.anchorInput('d1', 'nfc');   // item 3a: walk there is the third consumer
    const mw = world(mut, { missionTask: true, walk: true }); mw.A.anchorInput('T1', 'qr');
    const none = world(mut, {}); const okNone = none.A.anchorInput('T1', 'scan');
    R.A2 = { both: [both.rec.scanCalls.length, both.rec.missionCalls.length], mission: [mOnly.rec.scanCalls.length, mOnly.rec.missionCalls.length], none: [none.rec.scanCalls.length, none.rec.missionCalls.length, okNone],
      lines: [both.rec.logs.find(l => /§ANCHOR_IN/.test(l)), mOnly.rec.logs.find(l => /§ANCHOR_IN/.test(l)), none.rec.logs.find(l => /§ANCHOR_IN/.test(l))] };
    R.A2.walk = [walk.rec.walkCalls.length, mw.rec.walkCalls.length, mw.rec.missionCalls.length];
    R.A2.ok = R.A2.both.join() === '1,0' && R.A2.mission.join() === '0,1' && R.A2.none.join() === '0,0,false' && R.A2.walk.join() === '1,0,1' && /to=pick/.test(R.A2.lines[0]) && /to=mission/.test(R.A2.lines[1]) && /to=none/.test(R.A2.lines[2]); }
  // A3: no Web NFC
  { const W = world(mut, {}); const r = [W.AR.nfc(() => {}), W.AR.nfc(() => {}), W.AR.nfc(() => {})];
    const said = W.rec.logs.filter(l => /§ANCHOR_READ nfc=unsupported/.test(l)).length;
    R.A3 = { nulls: r.every(x => x === null), said, ok: r.every(x => x === null) && said === 1 }; }
  // A4: a URL record and a text record in one tag
  { const W = world(mut, { ndef: true }); const got = [];
    W.AR.nfc((id, via) => { got.push([id, via]); return false; }); W.rec.ndef.onreading({ message: { records: [urlRec('https://example.invalid/x'), textRec('0LmR_Oafz6LvpHnBLJOGi$')] } });
    R.A4 = { got, nav: W.rec.nav, ok: got.length === 1 && got[0][0] === '0LmR_Oafz6LvpHnBLJOGi$' && got[0][1] === 'nfc' && W.rec.nav.length === 0 }; }
  // A5: the camera stops itself on a true onId
  { const W = world(mut, { codes: [null, 'wrong', 'T1', 'T1', 'T1'] }); const seen = [];
    W.AR.camera({ play() {} }, (id, via) => { seen.push([id, via]); return id === 'T1'; }); await settle(60);
    R.A5 = { seen, tracksStopped: W.rec.tracks.map(t => t.stopped), detects: W.rec.detects, ok: seen.length === 2 && seen[1][0] === 'T1' && seen[1][1] === 'qr' && W.rec.tracks.length === 1 && W.rec.tracks[0].stopped }; }
  // A6: a simulated reader says so
  { const W = world(mut, { pickOpen: true }); let feed = null;
    W.AR.reader('gate', { simulated: true, start(f) { feed = f; }, stop() {} }); feed('GATE-1');
    const ln = W.rec.logs.find(l => /§ANCHOR_IN via=rfid/.test(l)) || '';
    R.A6 = { line: ln, readerLine: W.rec.logs.find(l => /§ANCHOR_READ reader=gate simulated=/.test(l)) || '', ok: /simulated=true/.test(ln) && /simulated=true/.test(W.rec.logs.find(l => /§ANCHOR_READ reader=gate simulated=/.test(l)) || '') }; }
  // A7: hostile payloads at the entry
  { const W = world(mut, { pickOpen: true }); const bad = ['https://example.invalid/x', 'javascript:alert(1)', '<script>alert(1)</script>', 'A'.repeat(10240)];
    bad.forEach(b => W.A.anchorInput(b, 'scan'));
    R.A7 = { passed: W.rec.scanCalls.map(c => c[0] === bad[W.rec.scanCalls.indexOf(c)]), nav: W.rec.nav, dom: W.rec.dom, logsHoldPayload: W.rec.logs.some(l => bad.some(b => l.indexOf(b) >= 0)),
      ok: W.rec.scanCalls.length === 4 && W.rec.nav.length === 0 && W.rec.dom.length === 0 && !W.rec.logs.some(l => bad.some(b => l.indexOf(b) >= 0)) }; }
  // A8: the glasses go live at a label the consumer took, never at one it refused
  { const K = world(mut, { known: ['0LmR_Oafz6LvpHnBLJOGi$'] }); K.A.anchorInput('0LmR_Oafz6LvpHnBLJOGi$', 'qr'); K.A.anchorInput('0LmR_Oafz6LvpHnBLJOGi$', 'qr');
    const U = world(mut, { known: ['0LmR_Oafz6LvpHnBLJOGi$'] }); U.A.anchorInput('NOT-IN-MODEL', 'qr');
    const kl = K.rec.logs.filter(l => /^§HUD_DEVICE live /.test(l)), ul = U.rec.logs.filter(l => /^§HUD_DEVICE live /.test(l));
    R.A8 = { known: { live: K.A.hudDeviceLive, lines: kl }, refused: { live: U.A.hudDeviceLive, lines: ul }, ok: K.A.hudDeviceLive === true && kl.length === 1 && /why=label-qr$/.test(kl[0]) && U.A.hudDeviceLive === false && ul.length === 0 }; }
  return R;
}

(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const R = await run(null);
    ck('A1', R.A1.ok, 'one id via qr/nfc/rfid -> scanInput calls ' + JSON.stringify(R.A1.calls));
    ck('A2', R.A2.ok, 'order: pick+mission -> [scan,mission]=' + JSON.stringify(R.A2.both) + ' · mission only -> ' + JSON.stringify(R.A2.mission) + ' · neither -> ' + JSON.stringify(R.A2.none) + ' · walk there only -> walk calls ' + R.A2.walk[0] + ', mission+walk -> walk ' + R.A2.walk[1] + ' mission ' + R.A2.walk[2] + ' · ' + JSON.stringify(R.A2.lines));
    ck('A3', R.A3.ok, 'no NDEFReader: three nfc() calls null=' + R.A3.nulls + ' unsupported lines=' + R.A3.said + ' (want 1)');
    ck('A4', R.A4.ok, 'tag [url, text] -> onId ' + JSON.stringify(R.A4.got) + ' navigation ' + JSON.stringify(R.A4.nav));
    ck('A5', R.A5.ok, 'camera codes [none, wrong, T1, …] -> onId ' + JSON.stringify(R.A5.seen) + ' then stopped: tracks stopped ' + JSON.stringify(R.A5.tracksStopped) + ' detects ' + R.A5.detects);
    ck('A6', R.A6.ok, 'simulated reader -> ' + R.A6.readerLine + ' · ' + R.A6.line);
    ck('A8', R.A8.ok, 'known label -> live=' + R.A8.known.live + ' ' + JSON.stringify(R.A8.known.lines) + ' (two reads, one line) · refused label -> live=' + R.A8.refused.live + ' ' + JSON.stringify(R.A8.refused.lines));
    ck('A7', R.A7.ok, 'hostile payloads -> consumer got each as an opaque string ' + R.A7.passed.length + '/4, navigation ' + R.A7.nav.length + ', reader DOM writes ' + R.A7.dom.length + ', payload echoed into a log line ' + R.A7.logsHoldPayload);
    for (const [mut, id] of [['nfcAsUrl', 'A4'], ['orderSwap', 'A2'], ['rfidReal', 'A6'], ['camNoStop', 'A5'], ['liveOnAnyRead', 'A8']]) {
      const M = await run(mut), caught = !M[id].ok; if (caught) red++;
      S('RED ' + mut + ' ' + id + ' ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + JSON.stringify(M[id]).slice(0, 260));
    }
  } catch (e) { S('§WITNESS_ERR ' + e.stack.split('\n').slice(0, 4).join(' | ')); fail++; }
  S('§W-ANCHOR-READ checks=' + checks + ' fail=' + fail + ' red=' + red + '/5 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 5 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
