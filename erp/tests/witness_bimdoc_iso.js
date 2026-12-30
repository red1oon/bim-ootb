#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-BIMDOC-ISO: bim-ootb prompts/SPEC_COORDINATION.md §C5 (ISO 19650 status names on BIM Document).
// ISSUE IT PROVES OR DISPROVES: BIM Document shows a firm's title-block words (Draft / Issued for review / Issued for construction / Superseded);
//   a client working to ISO 19650 asks for the CDE states and the UK suitability codes. The twin rule says the STORED values must not move.
// CLAIMS (denominators read from the plugin's own dictionary rows, never a hand count of what the code happens to hold):
//   S1 NAMES     of the N status rows of reference 'BIM Document Status', X carry the display name ruled in SPEC_COORDINATION §C5 (source: UK BIM
//                Framework Guidance Part C ed. 1 2020, Fig. 2 = ISO 19650-1 Fig. 10 states; Table 2 = ISO 19650-2 NA Table NA.1 codes).
//   S2 STORED    of the N status rows, X keep the stored value DR / IP / CO / RE (the value column is what every SQL and the FSM read).
//   S3 OLDWORDS  of the N status rows, X keep the firm's old word in the Description (nothing lost for a firm that prints the old words).
//   S4 FSM       FAMILY.allow equals the ruled transition set of §BIMDOC-3 exactly; FAMILY.labels.status names equal the list names.
//   S5 LITERALS  every DocStatus='..' / docstatus === '..' literal in the plugin is one of the 4 stored codes (a renamed stored value would show here).
//   R1 RED       the judge fed the old names says S1 FAIL (the claim can fail).
// Verdict PASS | FAIL | INCONCLUSIVE (N = 0). READ THE LOG: erp/tests/logs/w_bimdoc_iso.log
'use strict';
const fs = require('fs'), path = require('path');
const LOG = path.join(__dirname, 'logs', 'w_bimdoc_iso.log'); fs.mkdirSync(path.dirname(LOG), { recursive: true });
const out = []; const say = (s) => { out.push(s); console.log(s); };
const WANT = { DR: 'Work in progress (S0)', IP: 'Shared - S3 Suitable for review and comment', CO: 'Published - A Authorized and accepted', RE: 'Archive (superseded)' };
const OLD = { DR: 'Draft', IP: 'Issued for review', CO: 'Issued for construction', RE: 'Superseded' };
const ALLOW = { DR: ['PR', 'CO'], IN: ['PR'], IP: ['CO'], CO: [], RE: [] };
(async () => {
  const src = path.join(__dirname, '..', 'plugins', 'bim_document.mjs');
  const M = await import(src);
  const refs = M.manifest.dictionary.find((d) => d.table === 'ad_reference').rows;
  const ref = refs.find((r) => r.name === 'BIM Document Status');
  const rows = ref ? M.manifest.dictionary.find((d) => d.table === 'ad_ref_list').rows.filter((r) => r.ad_reference_id === ref.ad_reference_id) : [];
  const N = rows.length, v = [];
  say('§W-BIMDOC-ISO N=' + N + ' rows=' + JSON.stringify(rows.map((r) => [r.value, r.name, r.description])));
  const judge = (rs, names) => rs.filter((r) => names[r.value] === r.name).length;
  const verdict = (k, ok, detail) => { v.push(ok); say('§W-BIMDOC-ISO ' + k + ' ' + (N ? (ok ? 'PASS' : 'FAIL') : 'INCONCLUSIVE') + ' ' + detail); };
  const s1 = judge(rows, WANT); verdict('S1 NAMES', s1 === N && N === 4, s1 + ' of ' + N);
  const s2 = rows.filter((r) => Object.prototype.hasOwnProperty.call(WANT, r.value)).length; verdict('S2 STORED', s2 === N && N === 4, s2 + ' of ' + N + ' values in {DR,IP,CO,RE}');
  const s3 = rows.filter((r) => r.description && r.description.indexOf(OLD[r.value]) >= 0).length; verdict('S3 OLDWORDS', s3 === N && N === 4, s3 + ' of ' + N);
  const lab = M.FAMILY.labels.status, labOk = rows.every((r) => lab[r.value] === r.name);
  const allowOk = JSON.stringify(M.FAMILY.allow) === JSON.stringify(ALLOW);
  verdict('S4 FSM', allowOk && labOk, 'allow=' + JSON.stringify(M.FAMILY.allow) + ' labelsMatchList=' + labOk);
  const text = fs.readFileSync(src, 'utf8'), lits = [];
  text.replace(/docstatus\s*(?:===?|<>|!==?)\s*'([A-Z?]{2})'|DocStatus\s*(?:=|<>)\s*'([A-Z?]{2})'|docstatus:\s*'([A-Z?]{2})'/gi, (m, a, b, c) => { lits.push(a || b || c); return m; });
  const bad = lits.filter((x) => !Object.prototype.hasOwnProperty.call(WANT, x));
  verdict('S5 LITERALS', lits.length > 0 && bad.length === 0, lits.length + ' literals, outside the 4 codes: ' + JSON.stringify(bad));
  const r1 = judge(rows.map((r) => Object.assign({}, r, { name: OLD[r.value] })), WANT); verdict('R1 RED', r1 < N, 'S1 judge fed rows carrying the old names: ' + r1 + ' of ' + N + (r1 < N ? ' (S1 would say FAIL: the claim can fail)' : ' (S1 cannot fail: bad)'));
  const pass = N > 0 && v.every(Boolean);
  say('§W-BIMDOC-ISO VERDICT ' + (N ? (pass ? 'PASS' : 'FAIL') : 'INCONCLUSIVE') + ' pass=' + v.filter(Boolean).length + ' fail=' + v.filter((x) => !x).length);
  fs.writeFileSync(LOG, out.join('\n') + '\n');
  process.exit(pass ? 0 : 1);
})().catch((e) => { say('§W-BIMDOC-ISO INCONCLUSIVE ' + e.stack); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(2); });
