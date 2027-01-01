// SPDX-License-Identifier: MIT
/**
 * gap_rig.js — the one frame of the "easy gaps" witnesses (prompts/SPEC_REVIT_LENS.md §10): the page driven by e2e_harness.js, the judging by witness_kit/contract.js.
 * The body measures and hands in rows `row(id, what, got, want, tol)`: got = read from the page, the log or the exported IFC, want = said beforehand. Every row is one invariant.
 * The contract's red control spoils every `got`; each witness has its own <NAME>_BREAK besides, which breaks the page. No row = nothing judged = INCONCLUSIVE, never PASS.
 */
'use strict';
const { runE2E } = require('./e2e_harness'), { Witness } = require('../../witness_kit/contract');
const close = (a, b, tol) => typeof b === 'number' ? typeof a === 'number' && Math.abs(a - b) <= (tol || 1e-6) : Array.isArray(b) ? Array.isArray(a) && a.length === b.length && b.every((v, i) => close(a[i], v, tol)) : a === b;
const say = v => { const s = JSON.stringify(v); return s === undefined ? 'nothing' : s.length > 160 ? s.slice(0, 160) + '…' : s; };
const schema = { type: 'object', required: ['id', 'what', 'got', 'want'], properties: { id: { type: 'string', minLength: 1 }, what: { type: 'string', minLength: 1 } } };

/** @param {string} name @param {(t: object, row: Function) => Promise<string|void>} body  a text returned = why nothing (more) could be judged @param {object} [opts] of runE2E */
async function gap(name, body, opts) {
  const rows = []; let why = '';
  const row = (id, what, got, want, tol) => { rows.push({ id, what, got: got === undefined ? null : got, want, tol }); console.log('  ' + (close(got, want, tol) ? 'ok  ' : 'BAD ') + id + ' ' + what + '  got=' + say(got) + ' want=' + say(want)); };
  const page = await runE2E(name, async (t) => { why = (await body(t, row)) || ''; }, Object.assign({ noExit: true }, opts));
  if (why) console.log('  not judged: ' + why);
  if (!rows.length) { console.log('§WITNESS_E2E ' + name + ' pass=0 fail=' + page.fail + ' rows=0 verdict=' + (page.fail ? 'FAIL' : 'INCONCLUSIVE')); process.exit(page.fail ? 1 : 2); }
  const W = Witness(name.replace(/^W-/, '').replace(/-/g, '_')).population(() => rows).schema(schema).redControl(L => L.map(r => Object.assign(r, { got: { spoiled: true } })));
  rows.forEach((r, i) => W.invariant(r.id + ' ' + r.what, L => close(L[i].got, L[i].want, L[i].tol)));
  const c = W.run(), fail = c.fail + page.fail; console.log('§WITNESS_E2E ' + name + ' pass=' + (c.pass + page.pass) + ' fail=' + fail + ' rows=' + rows.length + ' verdict=' + (fail ? 'FAIL' : why ? 'INCONCLUSIVE' : 'PASS')); process.exit(fail ? 1 : why ? 2 : 0);
}

/** The hands and the eyes shared by the bodies: a plan view, a real click at a point of the model, typed text, the exported IFC read again. */
function hands(t) {
  const pg = t.pg, sleep = t.sleep;
  const H = {
    until: async (f, ms) => { const e = Date.now() + (ms || 20000); while (Date.now() < e) { const v = await f(); if (v) return v; await sleep(80); } return null; },
    still: () => H.until(() => pg.evaluate(() => !window.__flyLive), 15000),
    /** Look straight down on (x, y) from a height. (lookFrom first: it ends a flight to the last selection, which on a loaded machine lasts long and would pull the view back.) */
    plan: async (x, y, h) => { await pg.evaluate((x, y, h) => { Bonsai.lookFrom('Top'); const c = A.camera, k = A.controls; c.up.set(0, 1, 0); c.position.set(x, y, h); k.target.set(x, y, 0); k.update(); c.updateMatrixWorld(true); if (A.requestRender) A.requestRender(); }, x, y, h); await sleep(250); },
    look: async (from, at) => { await pg.evaluate((p, q) => { Bonsai.lookFrom('Iso'); const c = A.camera, k = A.controls; c.up.set(0, 0, 1); c.position.set(...p); k.target.set(...q); k.update(); c.updateMatrixWorld(true); if (A.requestRender) A.requestRender(); }, from, at); await sleep(250); },
    px: p => pg.evaluate(p => { const v = new THREE.Vector3(...p).project(A.camera), r = A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, p),
    /** A real press at a point of the model, once nothing of the page lies over it. */
    click: async p => { const q = await H.px(p); const free = await H.until(() => pg.evaluate(q => { const e = document.elementFromPoint(q[0], q[1]); return e === A.renderer.domElement; }, q), 9000); if (!free) console.log('  the click at ' + q.map(Math.round) + ' is covered');
      await pg.mouse.move(q[0], q[1]); await sleep(60); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); },
    type: async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); await pg.keyboard.type(String(v)); },
    blur: () => pg.evaluate(() => { if (document.activeElement) document.activeElement.blur(); }),
    undo: async () => { await H.blur(); await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(900); },
    rows: n => pg.evaluate(n => Bonsai.oplog._geomOps().slice(n || 0).map(o => ({ id: o.id, op: o.op_type, p: o.parameters })), n),
    count: () => pg.evaluate(() => Bonsai.oplog.db ? Bonsai.oplog._geomOps().length : 0),
    select: async f => { await pg.evaluate(f => Bonsai.select(f), f); await sleep(700); await H.still(); },
    box: f => pg.evaluate(f => { const m = Bonsai.meshFor(f); if (!m) return null; const b = new THREE.Box3().setFromObject(m); return [...b.min.toArray(), ...b.max.toArray()]; }, f),
    ribbon: async () => { if (!await pg.evaluate(() => !!(window.RevitLens && RevitLens.on))) { await t.clickSel('#m-pill'); await H.until(() => pg.evaluate(() => !!(window.RevitLens && RevitLens.on)), 30000); await sleep(600); } },
    /** Press a command of the ribbon by its id, through its drop-down when it stands in one. */
    command: async id => { const q = await pg.evaluate(id => { const r = RevitLens.table.rows.find(r => r.id === id), b = [...document.querySelectorAll('#rl .rl-tab')].find(b => b.dataset.tab === r.tab); if (!b.classList.contains('on')) b.click(); return r.drop ? r.panel + '/' + r.drop : null; }, id); await sleep(150);
      if (q) { await pg.click('#rl [data-drop="' + q + '"]'); await sleep(150); await pg.click('#rl-menu [data-id="' + id + '"]'); } else await pg.click('#rl [data-id="' + id + '"]'); await sleep(500); },
    /** The IFC as the export writes it. @returns {Promise<Uint8Array>} */
    ifc: async () => new Uint8Array(Buffer.from(await pg.evaluate(async () => { const r = await Bonsai.ifc.exportModel({ download: false }); let s = ''; for (let i = 0; i < r.bytes.length; i += 8192) s += String.fromCharCode.apply(null, r.bytes.subarray(i, i + 8192)); return btoa(s); }), 'base64')),
    /** Read with web-ifc in Node. @returns {Promise<{all: (type: string) => object[], line: (id: number) => object, val: Function}>} */
    read: async bytes => { const W = require(require('path').join(process.env.HOME, 'bim-compiler', 'node_modules', 'web-ifc')), api = new W.IfcAPI(); await api.Init(); const m = api.OpenModel(bytes), line = id => api.GetLine(m, id);
      return { all: type => { const v = api.GetLineIDsWithType(m, W[type]), L = []; for (let i = 0; i < v.size(); i++) L.push(line(v.get(i))); return L; }, line, val: x => x == null ? null : x.value !== undefined ? x.value : x }; } };
  return H;
}
module.exports = { gap, hands };
