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
module.exports = { gap };
