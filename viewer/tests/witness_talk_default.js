// ⚠ DO NOT REMOVE — WITNESS W-TALK-DEFAULT (2026-12-07, prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait" items 1-3). READ viewer/tests/witness_talk_default.log AFTER EVERY RUN; the exit code is not evidence.
// OWNER 2026-12-07: "mobile is default to talk ON" · "default ON until user touches it's icon to toggle Off". ISSUE: which device starts Talk by itself, and what the remembered choice does. The pure decision autoPlan(caps, store) of viewer/find_talk.js.
// THE TRUTH (written here from the owner's sentences, not read from find_talk.js): auto-start iff the device is a PHONE and its stored choice is not OFF and the last automatic start was not refused; a desktop never; the icon writes the choice.
//   D1 the whole table: caps { phone | desktop | touch-laptop (touch, wide) } x stored { none | on | off } x autoblock { none | set } = 18 rows, each row's expected auto + why
//   D2 the icon's memory: writeOn(true) -> 'on' and clears the autoblock; writeOn(false) -> 'off'; a throwing store (private mode) never throws and reads as no choice
//   D3 main.js (the boot-resident line) reads the SAME key as find_talk.js, and gates on the SAME phone probe (window._caps.phone, config.js)
//   MUT (each must make ITS check FAIL): phone ignored (a desktop auto-starts) -> D1 · stored OFF ignored -> D1 · autoblock ignored -> D1 · writeOn(false) writes 'on' -> D2
//   INCONCLUSIVE when a check judged nothing or a mutant is not detected — never PASS.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const SRC = fs.readFileSync(path.join(ROOT, 'viewer/find_talk.js'), 'utf8'), MAIN = fs.readFileSync(path.join(ROOT, 'viewer/main.js'), 'utf8');
const load = src => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, exports: m.exports, console, JSON, Math, Object, Array, String, Number, RegExp, Error, Date, Promise }); return m.exports; };
const LOG = fs.createWriteStream(path.join(__dirname, 'witness_talk_default.log')); const L = s => { console.log(s); LOG.write(s + '\n'); };
const mem = (init, throws) => { const m = new Map(Object.entries(init || {})); return { getItem: k => { if (throws) throw new Error('private'); return m.has(k) ? m.get(k) : null; }, setItem: (k, v) => { if (throws) throw new Error('private'); m.set(k, String(v)); }, removeItem: k => { if (throws) throw new Error('private'); m.delete(k); }, m }; };
const KEY = 'bim_find_talk_on_v1', BLK = 'bim_find_talk_autoblock_v1';   // the keys, written independently of find_talk.js (D3 compares them with the source)
let fail = 0, vac = 0, red = 0, redN = 0; const R = {};
const ok = (id, c, m, vacuous) => { if (vacuous) vac++; else if (!c) fail++; R[id] = !!c && !vacuous; L((vacuous ? 'INCONCLUSIVE ' : c ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
const CAPS = { phone: { touch: true, narrow: true, phone: true }, desktop: { touch: false, narrow: false, phone: false }, touchLaptop: { touch: true, narrow: false, phone: false } };
function table() {   // the owner's sentences, as a table: [caps, stored, autoblock] -> auto
  const rows = []; for (const [cn, caps] of Object.entries(CAPS)) for (const st of [null, 'on', 'off']) for (const bl of [null, 'download-declined']) {
    const auto = caps.phone && st !== 'off' && !bl; const why = !caps.phone ? 'desktop' : st === 'off' ? 'remembered-off' : bl ? 'autoblock:' + bl : 'phone-default'; rows.push({ cn, caps, st, bl, auto, why }); }
  return rows; }
const d1 = F => { const bad = []; let n = 0, autos = 0; for (const r of table()) { const init = {}; if (r.st) init[KEY] = r.st; if (r.bl) init[BLK] = r.bl; const p = F.autoPlan(r.caps, mem(init)); n++; if (r.auto) autos++;
  if (p.auto !== r.auto || p.why !== r.why) bad.push(`${r.cn}/stored=${r.st || 'none'}/block=${r.bl || 'none'}: got auto=${p.auto} why=${p.why}, want auto=${r.auto} why=${r.why}`); } return { bad, n, autos }; };
const d2 = F => { const bad = []; const s = mem({ [BLK]: 'x' }); F.writeOn(s, false); if (s.m.get(KEY) !== 'off') bad.push('tap off wrote ' + s.m.get(KEY)); F.writeOn(s, true); if (s.m.get(KEY) !== 'on') bad.push('tap on wrote ' + s.m.get(KEY)); if (s.m.has(BLK)) bad.push('tap on did not clear the autoblock');
  const t = mem({}, true); try { F.writeOn(t, false); const p = F.autoPlan(CAPS.phone, t); if (p.auto !== true || p.stored !== null) bad.push('a throwing store did not read as no choice'); } catch (e) { bad.push('a throwing store threw: ' + e.message); }
  const s2 = mem({ [KEY]: 'garbage' }); if (F.readOn(s2) !== null) bad.push('a garbage value read as a choice'); return bad; };
(async () => {
  const F = load(SRC);
  { const r = d1(F); ok('D1', !r.bad.length && r.n === 18 && r.autos === 2, `autoPlan over ${r.n} rows (phone x stored none/on/off x autoblock none/set; the ${r.autos} that auto-start are the phone with stored none or on and no autoblock) ${r.bad.join(' | ')}`, r.n !== 18); }
  { const bad = d2(F); ok('D2', !bad.length, `the icon's memory: off / on written, on clears the autoblock, a throwing store reads as no choice, garbage reads as none ${bad.join(' | ')}`); }
  { const bad = []; const km = /localStorage\.getItem\('([a-z0-9_]+)'\) === 'off'/.exec(MAIN.slice(MAIN.indexOf('§TALK_DEFAULT (prompts'))), kf = /ON_KEY = '([a-z0-9_]+)'/.exec(SRC);
    if (!km || !kf) bad.push('a key not found'); else if (km[1] !== kf[1] || kf[1] !== KEY) bad.push(`keys differ: main.js ${km[1]} · find_talk.js ${kf[1]} · witness ${KEY}`);
    const blk = MAIN.slice(MAIN.indexOf('§TALK_DEFAULT (prompts'), MAIN.indexOf('§PARTS_VIEW (prompts')); if (!new RegExp("getItem\\('" + BLK + "'\\)").test(blk)) bad.push('main.js does not read the autoblock key ' + BLK); if (!/window\._caps && window\._caps\.phone/.test(blk)) bad.push('main.js does not gate on window._caps.phone'); if (/screen\.width|maxTouchPoints|userAgent/.test(blk)) bad.push('main.js re-derives the phone probe');
    ok('D3', !bad.length, `main.js and find_talk.js read the same key (${KEY}); the boot line gates on window._caps.phone and re-derives nothing ${bad.join(' | ')}`); }
  const mut = async (name, from, to, id, check) => { redN++; if (SRC.split(from).length !== 2) { vac++; L(`INCONCLUSIVE ${name} mutation pattern not found exactly once`); return; }
    let good; try { good = await check(load(SRC.replace(from, to))); } catch (e) { good = false; } const killed = !good; if (killed) red++; else fail++; L(`${killed ? 'PASS' : 'FAIL'} ${name} mutant -> ${id} ${killed ? 'FAILS as it must' : 'STILL PASSES — the check cannot see this defect'}`); };
  await mut('MUT phone-ignored', "if (!phone) return { auto: false, why: 'desktop'", "if (false) return { auto: false, why: 'desktop'", 'D1', async F2 => !d1(F2).bad.length);
  await mut('MUT stored-off-ignored', "if (stored === 'off') return", "if (false) return", 'D1', async F2 => !d1(F2).bad.length);
  await mut('MUT autoblock-ignored', "if (blocked) return", "if (false) return", 'D1', async F2 => !d1(F2).bad.length);
  await mut('MUT off-not-remembered', "store.setItem(ON_KEY, on ? 'on' : 'off');", "store.setItem(ON_KEY, 'on');", 'D2', async F2 => !d2(F2).length);
  const verdict = fail ? 'FAIL' : (vac || red < redN) ? 'INCONCLUSIVE' : 'PASS';
  L(`§W-TALK-DEFAULT checks=${Object.keys(R).length} fail=${fail} red=${red}/${redN} vacuous=${vac} verdict=${verdict}`);
  LOG.end(() => process.exit(fail ? 1 : verdict === 'PASS' ? 0 : 2));
})().catch(e => { console.error(e); process.exit(1); });
