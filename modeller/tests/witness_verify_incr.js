'use strict';
/**
 * W-VERIFY-INCR — prompts/SPEC_INCREMENTAL_FOLD.md §2 (Lever 1, V-INCR).
 * ISSUE: "every commit re-hashes the whole chain: 1.2 s on SampleCastle, ~2 s on Terminal" (bonsai_oplog.js
 * commit/commitGesture/commitSeedGroup -> KernelOps.verifyChain over EVERY row from genesis).
 * Real Open path (puppeteer, headless swiftshader), real oplog.commit(); the asserted values are the §KRN_CHAIN
 * log lines and wrapper timings of KernelOps.verifyChain / verifyFrom — never pixels.
 *
 *   V1  after a prior verified commit, a GEOM_MOVE commit logs `verifyFrom ... rows=1`, runs NO full verify,
 *       the verify part <= 50 ms, and its tip equals a fresh full verify's tip (the shortcut is not a different answer).
 *       RED on origin/main: there is no verifyFrom, the commit logs `verify OK len=<whole log>`.
 *   V2  tamper an OLD row behind the chain's back (oplog.tamperFirstGeom — stated scope): the commit still passes,
 *       the idle full check fails (§KRN_CHAIN_IDLE_FAIL) within debounce + 5 s, and the next commit is REFUSED.
 *   V4  the first commit after Open / reload() / importBytes() runs a FULL verify (_verified was dropped).
 *   (V3 = the existing W-CHAIN / W-BONSAI-SIGNED witnesses, run unchanged; see the RESULT in the spec.)
 * A claim whose population is empty prints INCONCLUSIVE, never PASS.
 * Usage: BLDG=Terminal node modeller/tests/witness_verify_incr.js   (BLDG defaults to Terminal)
 */
const path = require('path');
const { runE2E } = require(path.join(__dirname, 'e2e_harness.js'));
const BLDG = process.env.BLDG || 'Terminal';
const IDLE_BUDGET_MS = 2000 + 5000;   // spec §2 V2: debounce + 5 s

runE2E('W-VERIFY-INCR-' + BLDG, async (t) => {
  const pg = t.pg;
  await t.open(BLDG);
  // the seed settles when the scene's mesh count is stable for 4 s. NOT oplog.length: polling it mid-seed rebuilds the
  // _geomOps memo on every poll and stalled a loaded Terminal open for 900 s (measured 2026-12-11, probe ops=0).
  let lastM = -1, stable = 0;
  for (let i = 0; i < 900 && stable < 4; i++) {
    const m = await pg.evaluate(() => { const g = window.Bonsai && window.Bonsai.group ? window.Bonsai.group() : null; return g ? g.children.length : -1; });
    if (m > 0 && m === lastM) stable++; else stable = 0; lastM = m; await t.sleep(1000);
  }
  const last = await pg.evaluate(() => (window.Bonsai && window.Bonsai.oplog && window.Bonsai.oplog.db) ? window.Bonsai.oplog.length : -1);
  const claim = (name, popN, cond, detail) => {
    if (!(popN > 0)) { console.log('  ⚪ INCONCLUSIVE ' + name + '  population=0 ' + (detail || '')); return; }
    t.assert(name, !!cond, detail);
  };
  console.log('§VI-OPEN building=' + BLDG + ' ops=' + last);
  claim('V0 Open seeded an op-log (population of every claim below)', last, last > 0, 'ops=' + last);
  if (!(last > 0)) return;

  // wrappers record every verify the app runs: kind, wall ms, phase (inside a commit vs outside = the idle check)
  await pg.evaluate(() => {
    const V = window.__vi = { calls: [], phase: 'outside' };
    const KO = window.KernelOps;
    const wrap = (name, kind) => { const f = KO[name]; if (typeof f !== 'function') return; KO[name] = async function (...a) { const t0 = performance.now(); const r = await f.apply(this, a); V.calls.push({ kind, ms: performance.now() - t0, phase: V.phase, ok: !!(r && r.ok), len: r && r.len, rows: r && r.rows, from: r && r.from, tip: r && r.tip }); return r; }; };
    wrap('verifyChain', 'full'); wrap('verifyFrom', 'incr');
    const O = window.Bonsai.oplog, c = O.commit.bind(O);
    O.commit = async function (...a) { V.phase = 'commit'; try { return await c(...a); } finally { V.phase = 'outside'; } };
    window.__viTake = () => { const x = V.calls.slice(); V.calls.length = 0; return x; };
    window.__viHasIncr = typeof KO.verifyFrom === 'function';
  });
  const has = await pg.evaluate(() => window.__viHasIncr);
  console.log('§VI-BUILD KernelOps.verifyFrom present=' + has + ' (false = origin/main, V1 must be RED)');

  const src = await pg.evaluate(() => { const o = window.Bonsai.oplog._geomOps().find(x => x.op_type === 'GEOM_INSERT' && !x.parameters.anchorOnly); return o ? o.id : null; });
  claim('V0b a GEOM_INSERT exists to move', src != null ? 1 : 0, src != null, 'src=' + src);
  if (src == null) return;

  const take = () => pg.evaluate(() => window.__viTake());
  const move = () => pg.evaluate(async (fid) => { const r = await window.Bonsai.oplog.commit({ op_type: 'GEOM_MOVE', parameters: { parent: fid, dx: 0.1, dy: 0, dz: 0 } }, {}); return { id: r.id, verify: r.verify, tip: r.tip, len: window.Bonsai.oplog.db.exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0] }; }, src);
  const slogFrom = (i) => t.slog.slice(i).filter(l => /^§KRN_CHAIN/.test(l));
  // wait until the idle full check has reported (OK or FAIL) after index i of the slog; null = it did not within budgetMs
  const waitIdle = async (i, budgetMs) => { const t0 = Date.now(); while (Date.now() - t0 < budgetMs) { const l = t.slog.slice(i).find(x => /§KRN_CHAIN idle verify OK|§KRN_CHAIN_IDLE_FAIL/.test(x)); if (l) return l; await t.sleep(250); } return null; };

  // ── V4a: the first commit after Open verifies from whatever the OPEN established ──────────────────────
  // Open's own seed commit runs a full verify on small buildings (that sets _verified) and opts out on Terminal-scale seeds
  // (commitSeedGroup verify:false) — so the record may or may not exist. Claim: no record => ONE full verify of the whole
  // log; a record => resume from exactly that id with no full verify. Either way no whole-log pass is repeated needlessly.
  const pre = await pg.evaluate(() => { const V = window.Bonsai.oplog._verified; return V ? { id: V.id, count: V.count } : null; });
  await take(); let mark = t.slog.length;
  const c1 = await move();
  const k1 = (await take()).filter(x => x.phase === 'commit');
  const full1 = k1.filter(x => x.kind === 'full'), incr1 = k1.filter(x => x.kind === 'incr');
  console.log('§VI-V4a record-at-open=' + JSON.stringify(pre) + ' commit#1 calls=' + JSON.stringify(k1.map(x => ({ kind: x.kind, len: x.len, rows: x.rows, from: x.from }))));
  claim('V4a first commit after Open: no record => ONE full verify of the whole log; a record => verifyFrom(that id), no full verify', k1.length,
    pre ? (incr1.length === 1 && full1.length === 0 && incr1[0].from === pre.id) : (full1.length === 1 && incr1.length === 0 && full1[0].len === c1.len),
    'record=' + JSON.stringify(pre) + ' full=' + full1.length + ' incr=' + incr1.length + ' rows=' + c1.len);
  let idle = await waitIdle(mark, IDLE_BUDGET_MS + 15000);
  console.log('§VI-IDLE after commit#1: ' + idle);
  claim('V1-idle the idle full check ran after the commit and passed', has ? 1 : 0, idle && /idle verify OK/.test(idle) && (idle.match(/len=(\d+)/) || [])[1] == c1.len, String(idle));

  // ── V1: a second commit verifies ONLY the new row ───────────────────────────────────────────────────
  await take(); mark = t.slog.length;
  const c2 = await move();
  const k2 = (await take()).filter(x => x.phase === 'commit');
  const lines2 = slogFrom(mark);
  const full2 = k2.filter(x => x.kind === 'full'), incr2 = k2.filter(x => x.kind === 'incr');
  console.log('§VI-V1 commit#2 verify calls=' + JSON.stringify(k2.map(x => ({ kind: x.kind, ms: +x.ms.toFixed(1), len: x.len, rows: x.rows, from: x.from }))) + ' ' + lines2.join(' | '));
  claim('V1a commit logs `verifyFrom fromId=<previous commit> rows=1 ok=true`', 1,
    lines2.some(l => l === '§KRN_CHAIN verifyFrom fromId=' + c1.id + ' rows=1 ok=true'), 'expect fromId=' + c1.id + ' lines=' + JSON.stringify(lines2));
  claim('V1b no full verify ran inside the commit (main logs verify OK len=' + c2.len + ')', 1, full2.length === 0 && incr2.length === 1, 'full=' + full2.length + ' incr=' + incr2.length);
  claim('V1c the verify part of the commit is <= 50 ms', k2.length, k2.every(x => x.ms <= 50), 'ms=' + k2.map(x => x.ms.toFixed(1)).join(','));
  const fullNow = await pg.evaluate(() => window.Bonsai.oplog.verify());
  claim('V1d the incremental commit reported the same tip as a fresh full verify', 1, c2.verify === true && c2.tip === fullNow.tip && fullNow.ok, 'commitTip=' + String(c2.tip).slice(0, 12) + ' fullTip=' + String(fullNow.tip).slice(0, 12));
  await take();

  // ── V4b: reload() drops it (a peer surface may have written the shared store) ────────────────────────
  await pg.evaluate(async () => { await window.Bonsai.oplog.reload(); });
  await take();
  const c3 = await move(); const k3 = (await take()).filter(x => x.phase === 'commit');
  claim('V4b first commit after reload() runs a FULL verify', k3.length, k3.filter(x => x.kind === 'full').length === 1 && k3.filter(x => x.kind === 'incr').length === 0, 'calls=' + k3.map(x => x.kind + (x.len || x.rows || '')).join(','));
  // ── V4c: importBytes() drops it ─────────────────────────────────────────────────────────────────────
  await pg.evaluate(async () => { const O = window.Bonsai.oplog; await O.importBytes(O.db.export()); });
  await take();
  const c4 = await move(); const k4 = (await take()).filter(x => x.phase === 'commit');
  claim('V4c first commit after importBytes() runs a FULL verify', k4.length, k4.filter(x => x.kind === 'full').length === 1 && k4.filter(x => x.kind === 'incr').length === 0, 'calls=' + k4.map(x => x.kind + (x.len || x.rows || '')).join(','));
  // and the commit after that is incremental again (the record was re-established by the full verify)
  await waitIdle(t.slog.length - 1, IDLE_BUDGET_MS + 15000);
  const c5 = await move(); const k5 = (await take()).filter(x => x.phase === 'commit');
  claim('V4d the commit after a full verify is incremental again', has ? k5.length : 0, k5.filter(x => x.kind === 'incr').length === 1 && k5.filter(x => x.kind === 'full').length === 0, 'calls=' + k5.map(x => x.kind + (x.len || x.rows || '')).join(','));

  // ── V2: tamper an OLD row behind the chain's back (the stated scope) ─────────────────────────────────
  await waitIdle(t.slog.length - 1, IDLE_BUDGET_MS + 15000);   // let the previous commit's idle check finish first, so only OUR tamper can fail it
  const firstId = await pg.evaluate(() => window.Bonsai.oplog.db.exec("SELECT id FROM kernel_ops WHERE op_type LIKE 'GEOM%' ORDER BY id LIMIT 1")[0].values[0][0]);
  const tam = await pg.evaluate(async () => window.Bonsai.oplog.tamperFirstGeom());
  console.log('§VI-V2 tamperFirstGeom -> ' + JSON.stringify(tam));
  claim('V2-pre tamperFirstGeom is detected by a FULL verify (the tamper is real)', 1, tam.ok === false && tam.brokeAt != null, JSON.stringify(tam));
  await take(); mark = t.slog.length;
  const nBefore = await pg.evaluate(() => window.Bonsai.oplog.db.exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0]);
  let c6 = null, e6 = null; try { c6 = await move(); } catch (e) { e6 = String(e && e.message || e); }
  const k6 = (await take()).filter(x => x.phase === 'commit');
  claim('V2a the commit PASSES (stated scope: an old-row payload change is not the commit\'s to catch)', has ? 1 : 0, c6 && c6.verify === true && k6.every(x => x.kind === 'incr'), 'res=' + JSON.stringify(c6) + ' err=' + e6 + ' calls=' + k6.map(x => x.kind).join(','));
  const t0 = Date.now(); const fl = await waitIdle(mark, IDLE_BUDGET_MS + 1000); const dt = Date.now() - t0;
  console.log('§VI-V2 idle result after ' + dt + 'ms: ' + fl);
  claim('V2b the idle full check FAILS within debounce + 5 s and names the tampered row', has ? 1 : 0, fl && /§KRN_CHAIN_IDLE_FAIL/.test(fl) && new RegExp('brokeAt=' + firstId + '\\b').test(fl) && dt <= IDLE_BUDGET_MS + 1000, 'dt=' + dt + 'ms expect brokeAt=' + firstId + ' line=' + fl);
  let e7 = null, c7 = null; try { c7 = await move(); } catch (e) { e7 = String(e && e.message || e).split('\n')[0]; }
  const nAfter = await pg.evaluate(() => window.Bonsai.oplog.db.exec('SELECT COUNT(*) FROM kernel_ops')[0].values[0][0]);
  claim('V2c the NEXT commit is REFUSED (throws, no row appended)', has ? 1 : 0, !!e7 && !c7 && nAfter === nBefore + 1, 'err=' + e7 + ' rows ' + nBefore + '->' + nAfter + ' (+1 = the V2a commit only)');
  const errs = t.errs.length; t.assert('no page errors', errs === 0, 'pageerrors=' + errs + (errs ? ' first=' + t.errs[0] : ''));
}, { protocolTimeout: 1800000 });
