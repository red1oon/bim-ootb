#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-PAYTERM-VALID (bim-compiler prompts/SQLiteIDEMPIERE.md §G14; CARDINAL RULE: a payment term is valid exactly when legacy says so). READ THE LOG after every run.
// THE ISSUE it proves or disproves: the twin counted the schedule rows of a term in a table that does not exist, so EVERY payment term read valid, and a schedule row never touched its term
//   (MPaymentTerm.validate :148-181, MPaySchedule.beforeSave / afterSave / afterDelete :109-146, PaymentTermValidate.doIt).
// THE ORACLE: fixtures/payterm_validity_legacy.json = the same steps done on the running legacy through its web services (bim-compiler scripts/bridge/payterm_legacy.js). Each step is replayed here on two
//   paths: `model` (ModelLayer.save / DELETE, what the web service and the imports run) and `window` (BEFORE_SAVE, the host's own op, AFTER_SAVE, what a window's Save runs).
// FALSIFIERS: the old read put back, and the delete hook removed: both must differ from legacy. INCONCLUSIVE when the recording is missing or holds no invalid term.
// PROVES: erp/model_master.js paymentTermCheck paymentTermRows paymentTermValidate payScheduleParent, erp/processes/PaymentTermValidate.js doIt
'use strict';
const fs = require('fs'), path = require('path'), ERP = path.join(__dirname, '..'), FX = path.join(__dirname, 'fixtures/payterm_validity_legacy.json');
const say = (s) => console.log(s), lc = (o) => { const r = {}; Object.keys(o || {}).forEach((k) => { r[k.toLowerCase()] = o[k]; }); return r; };
const numbers = (t) => t == null ? null : String(t).replace(/\d+\.\d+/g, (x) => String(Number(x)));   // the pilot's web service stores 50 as 50.0 (the recording's `stored`), so its text prints 50.0: numbers are compared as numbers
const refusal = (t) => t == null ? null : numbers(String(t).replace(/^§AD_ERROR [a-z_]+: /, '').replace(/^Cannot save record in [A-Za-z_]+: /, ''));
(async function main() {
  if (!fs.existsSync(FX)) { say('§PAYTERM_VERDICT INCONCLUSIVE no legacy recording'); process.exit(3); }
  const L = JSON.parse(fs.readFileSync(FX, 'utf8'));
  if (!L.answers.some((a) => a.term === 'N')) { say('§PAYTERM_VERDICT INCONCLUSIVE the recording holds no invalid term: nothing to judge'); process.exit(3); }
  if (!process.env.SQLJS) { try { process.env.SQLJS = require.resolve('sql.js'); } catch (e) { process.env.SQLJS = path.join(ERP, 'sqljs', 'sql-wasm.js'); } }
  const k = await require(path.join(ERP, 'ws_kernel.js')).load(), ML = k.ML, P = require(path.join(ERP, 'ad_process.js'));
  const S = { clientId: 11, orgId: 11, userId: 101, roleId: 102, warehouseId: 103, actor: 'witness:payterm' };
  const CLS = k.q('SELECT classname AS c, name AS n FROM ad_process WHERE ad_process_id=243')[0];
  // one save on each path -> { ok, error, id }
  function saveModel(t, id, ch) {
    const r = k.inTrx(S, null, (trx) => { const sv = ML.save(trx, t, id == null ? null : trx.get(t, id), id == null ? ML.newPO(trx, t, Object.assign({ ad_client_id: 11 }, ch)) : ch); return { ok: sv.ok, error: sv.error }; });
    return { ok: r.ok, error: r.error, id: r.ok && id == null ? k.q('SELECT MAX(' + t + '_id) AS m FROM ' + t)[0].m : id };
  }
  function saveWindow(t, id, ch) {
    const old = id == null ? null : k.q('SELECT * FROM ' + t + ' WHERE ' + t + '_id=?', [id])[0], rec = Object.assign({}, old || { ad_client_id: 11, isactive: 'Y' }, ch);
    const b = ML.run(k.q, k.env(S), { table: t, timing: 'BEFORE_SAVE', record: rec, old: old, isNew: !old }); if (!b.ok) return { ok: false, error: b.error || b.msg, id: id };
    const now = Object.assign({}, rec, b.derived || {}), nid = old ? id : k.q('SELECT MAX(' + t + '_id) AS m FROM ' + t)[0].m + 1; now[t + '_id'] = nid;
    const host = old ? { op_type: 'CRUD_UPDATE', table: t, id: id, changes: Object.keys(now).reduce((o, c) => { if (String(now[c]) !== String(old[c])) o[c] = { old: old[c], new: now[c] }; return o; }, {}) } : { op_type: 'CRUD_CREATE', table: t, fields: now };
    const a = ML.run(k.q, k.env(S), { table: t, timing: 'AFTER_SAVE', record: now, old: old, isNew: !old }); if (!a.ok) return { ok: false, error: a.error || a.msg, id: id };
    k.commit(S, [host].concat(a.ops)); return { ok: true, id: nid };   // the model's ops of these rules name only stored rows, no {__opRef}
  }
  function del(t, id) { const r = ML.run(k.q, k.env(S), { table: t, timing: 'DELETE', id: id }); if (r.ok) k.commit(S, r.ops); return { ok: r.ok, error: r.error || r.msg }; }
  function button(id) {
    if (!P.JAVA[CLS.c]) return { ok: false, error: 'no port of ' + CLS.c };
    const r = P.runJava(k.q, k.env(S), { AD_Process_ID: 243, className: CLS.c, title: CLS.n, Record_ID: id, Table_ID: 113, params: {} }); if (r.ok) k.commit(S, r.ops || []); return { ok: !!r.ok, error: r.summary };
  }
  let runs = 0;
  function replay(pathName, save, tag) {
    const rows = {}; let term = null, equal = 0; const diffs = []; runs++;
    L.steps.forEach((s, i) => {
      const w = L.answers[i], set = lc(s.set); let r;
      if (s.do === 'newterm') { r = save('c_paymentterm', null, Object.assign(lc(L.term), { value: 'G14' + runs, name: 'G14-' + runs })); term = r.id; }
      else if (s.do === 'term') r = save('c_paymentterm', term, set.name ? { name: 'G14-' + runs + '-' + set.name } : set);
      else if (s.do === 'newrow') { r = save('c_payschedule', null, Object.assign(lc(L.row), { c_paymentterm_id: term }, set)); rows[s.row] = r.id; }
      else if (s.do === 'row') r = save('c_payschedule', rows[s.row], set);
      else if (s.do === 'delrow') { r = del('c_payschedule', rows[s.row]); delete rows[s.row]; }   // its key may be handed out again
      else r = button(term);
      const got = { ok: r.ok, term: (k.q('SELECT isvalid AS v FROM c_paymentterm WHERE c_paymentterm_id=?', [term])[0] || {}).v,
        rows: k.q('SELECT * FROM c_payschedule WHERE c_paymentterm_id=? ORDER BY c_payschedule_id', [term]).map((x) => Object.keys(rows).find((n) => rows[n] === x.c_payschedule_id) + ':' + Number(x.percentage) + '/' + x.isactive + '/' + x.isvalid).join(' '),
        text: s.do === 'button' || !r.ok ? refusal(r.error) : null };
      const want = { ok: w.ok, term: w.term, rows: w.rows.map((x) => x.row + ':' + Number(x.percentage) + '/' + x.isactive + '/' + x.isvalid).join(' '), text: s.do === 'button' || !w.ok ? refusal(w.msg) : null };
      const same = JSON.stringify(got) === JSON.stringify(want); if (same) equal++; else diffs.push(s.id);
      if (!tag) say('  §PAYTERM path=' + pathName + ' step=' + s.id + ' ' + s.do + ' ' + JSON.stringify(s.set || {}) + ' ' + (same ? 'EQUAL ' + JSON.stringify(got) : 'DIFF legacy=' + JSON.stringify(want) + ' ours=' + JSON.stringify(got)));
    });
    say('§PAYTERM_PATH path=' + pathName + (tag ? ' falsifier="' + tag + '"' : '') + ' steps_equal=' + equal + ' of ' + L.steps.length + (diffs.length ? ' differ=' + diffs.join(',') : ''));
    return equal === L.steps.length;
  }
  const model = replay('model', saveModel), window_ = replay('window', saveWindow);

  const T = ML.MODEL.c_paymentterm, R = ML.MODEL.c_payschedule;
  ML.registerModel('c_paymentterm', { beforeSave: (trx, r) => { let n = 0; try { n = trx.q('SELECT COUNT(*) AS n FROM c_paymentschedule WHERE c_paymentterm_id=?', [r.c_paymentterm_id])[0].n; } catch (e) { n = 0; } if (!n) r.isvalid = 'Y'; return null; } }, { owner: 'falsifier', rank: 99 });
  const f1 = replay('model', saveModel, 'the old read of c_paymentschedule'); ML.unregisterModel('c_paymentterm', 'falsifier');
  ML.registerModel('c_payschedule', { afterDelete: () => null }, { owner: 'falsifier', rank: 99 });
  const f2 = replay('model', saveModel, 'no re-check after a row is deleted'); ML.unregisterModel('c_payschedule', 'falsifier');
  const back = replay('model', saveModel, 'none (hooks restored)');
  const ok = model && window_ && !f1 && !f2 && back && !!T && !!R;
  say('§PAYTERM_VERDICT ' + (ok ? 'PASS' : 'FAIL') + ' W-PAYTERM-VALID paths_equal=' + (Number(model) + Number(window_)) + ' of 2 steps=' + L.steps.length + ' invalid_steps=' + L.answers.filter((a) => a.term === 'N').length + ' falsifiers_red=' + (Number(!f1) + Number(!f2)) + ' of 2');
  process.exit(ok ? 0 : 1);
})().catch((e) => { say('§PAYTERM_VERDICT FAIL crash ' + (e.stack || e)); process.exit(2); });
