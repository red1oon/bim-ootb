#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-BOM, node (prompts/SPEC_PARAMETRIC_FAMILY.md §2.0). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a family's pieces and their counts are not a BOM: the same strategies exist twice (the BOM engine and family_flex), and the quantities are
 * nowhere readable". Population = the public residents' OWN meshes (buildings/<B>_extracted.db component_geometries), Duplex and Clinic, every distinct
 * mesh of a door / window / furniture / railing. A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   B1  every accepted family's BOM lines sum (qty) to its piece count; the Clinic level rail at w + 0.5 → a REPEAT line qty 17
 *   B2  regression guard, byte-for-byte: this build vs FF_OLD (main's family_flex.js) on the same inputs — every accepted axis flexed to ext + 0.2 and
 *       ext − 0.1 (+ 0.5 / − 0.3 on an axis with runs): positions (bytes), indices, counts identical, or the same refusal
 *   B3  family_flex.js holds no stretch / count arithmetic of its own and calls SPAN and REPEAT (the shared engine)
 * usage: FF_OLD=<main's family_flex.js> node modeller/tests/witness_family_bom.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const NEWP = process.env.FF_PATH ? path.resolve(process.env.FF_PATH) : path.join(__dirname, '..', 'family_flex.js');
const NEW = require(NEWP), OLD = process.env.FF_OLD ? require(path.resolve(process.env.FF_OLD)) : null;
const find = b => [path.join(__dirname, '..', '..', 'buildings', b + '_extracted.db'), path.join(os.homedir(), 'bim-ootb', 'buildings', b + '_extracted.db')].find(p => fs.existsSync(p) && fs.statSync(p).size > 0);
const initSqlJs = require([path.join(__dirname, '..', '..', 'node_modules', 'sql.js'), path.join(os.homedir(), 'bim-compiler', 'node_modules', 'sql.js')].find(p => fs.existsSync(p)));
let pass = 0, fail = 0, inc = 0;
const ok = (name, c, why) => { if (c) pass++; else fail++; console.log('§FB ' + (c ? 'PASS' : 'FAIL') + ' ' + name + ' — ' + why); };
const INC = (name, why) => { inc++; console.log('§FB INCONCLUSIVE ' + name + ' — ' + why); };
const arr = (vb, fb) => [new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength))];
const same = (a, b) => { if (!a || !b || a.length !== b.length) return false; const x = Buffer.from(a.buffer, a.byteOffset, a.byteLength), y = Buffer.from(b.buffer, b.byteOffset, b.byteLength); return x.equals(y); };

(async () => {
  const SQL = await initSqlJs();
  console.log('§FB rule new=' + NEWP + ' old=' + (process.env.FF_OLD || '(none: B2 INCONCLUSIVE)'));
  let fam = 0, sumOk = 0, sumBad = [], cmp = 0, diff = [], rail17 = null, slopeNew = [];
  for (const B of ['Duplex', 'Clinic']) {
    const f = find(B); if (!f) { console.log('§FB db ' + B + ' missing'); continue; }
    const db = new SQL.Database(fs.readFileSync(f));
    const R = db.exec(`select m.ifc_class, min(m.element_name), g.geometry_hash, g.vertices, g.faces from elements_meta m join element_instances i using(guid) join component_geometries g on g.geometry_hash = i.geometry_hash
      where m.ifc_class in ('IfcDoor','IfcWindow','IfcFurnishingElement','IfcFurniture','IfcRailing') group by g.geometry_hash order by g.geometry_hash`)[0];
    let nB = 0, cB = 0;
    for (const [cls, name, h, vb, fb] of (R ? R.values : [])) {
      const [p, ix] = arr(vb, fb), A = NEW.analyse(p, ix);
      const acc = ['w', 'h'].filter(r => A.axes[r] && A.axes[r].ok); if (!acc.length) continue;
      fam++; nB++;
      // B1 Σ qty = pieces
      if (!NEW.bomOf) { sumBad.push(B + ' ' + h + ': no bomOf (the family is not a BOM)'); continue; }
      const bom = NEW.bomOf(A, {}), q = bom.lines.reduce((s, L) => s + L.qty, 0);
      if (q === bom.pieces) sumOk++; else sumBad.push(B + ' ' + h + ' Σqty ' + q + ' ≠ pieces ' + bom.pieces);
      if (h === '568e0565501c07fa') { const b2 = NEW.bomOf(A, { w: A.axes.w.ext + 0.5 }); rail17 = { line: NEW.bomLine(b2, h), rep: b2.lines.filter(L => L.strategy.w === 'REPEAT') }; console.log(rail17.line); }
      if (nB <= 3) console.log(NEW.bomLine(bom, B + ':' + h + ' (' + cls + ' "' + String(name).slice(0, 40) + '")'));
      // B2 byte-for-byte vs main
      if (!OLD) continue;
      const AO = OLD.analyse(p, ix);
      for (const r of acc) {
        const ds = A.axes[r].runs ? [0.2, -0.1, 0.5, -0.3] : [0.2, -0.1];
        for (const d of ds) {
          const size = {}; size[r] = A.axes[r].ext + d; cmp++; cB++;
          const bN = NEW.check(A, r, size[r]), bO = OLD.check(AO, r, size[r]);
          if (!bN && bO && bO.reason === 'family-oblique-band' && A.axes[r].slope) { slopeNew.push(B + ' ' + h + ' ' + r); continue; }   // §2.4 the intended coverage: main refused, the slope rule accepts (judged by W-FAMILY-YELLOW)
          if (bN || bO) { if (!bN || !bO || bN.reason !== bO.reason) diff.push(B + ' ' + h + ' ' + r + (d > 0 ? '+' : '') + d + ' refusal new=' + (bN && bN.reason) + ' old=' + (bO && bO.reason)); continue; }
          const FN = NEW.flex(p, A, size, ix), FO = OLD.flex(p, AO, size, ix);
          const pos = same(FN.positions, FO.positions), ind = (FN.indices == null && FO.indices == null) || same(FN.indices, FO.indices), cnt = JSON.stringify((FN.counts || []).map(c => c.n)) === JSON.stringify((FO.counts || []).map(c => c.n));
          if (!(pos && ind && cnt)) { let mx = 0; if (FN.positions.length === FO.positions.length) for (let i = 0; i < FN.positions.length; i++) mx = Math.max(mx, Math.abs(FN.positions[i] - FO.positions[i]));
            diff.push(B + ' ' + h + ' ' + r + (d > 0 ? '+' : '') + d + ' positions ' + (pos ? 'same' : 'DIFFER max ' + mx) + ' indices ' + (ind ? 'same' : 'DIFFER') + ' counts ' + (cnt ? 'same' : JSON.stringify([(FN.counts || []).map(c => c.n), (FO.counts || []).map(c => c.n)]))); }
        }
      }
    }
    console.log('§FB ' + B + ' families=' + nB + ' comparisons=' + cB);
  }
  if (!fam) INC('B1', 'no accepted family judged'); else ok('B1 Σ qty = pieces on every accepted family', sumBad.length === 0, sumOk + ' of ' + fam + (sumBad.length ? '; ' + sumBad.slice(0, 3).join('; ') : ''));
  if (!rail17) INC('B1 rail', 'Clinic level rail 568e0565501c07fa not found'); else ok('B1 Clinic level rail w + 0.5 → a REPEAT line qty 17', rail17.rep.length === 1 && rail17.rep[0].qty === 17, JSON.stringify(rail17.rep));
  if (!OLD) INC('B2', 'FF_OLD not given'); else if (!cmp) INC('B2', 'nothing compared'); else ok('B2 byte-for-byte = main on ' + (cmp - slopeNew.length) + ' flexes (positions, indices, counts, refusals); ' + slopeNew.length + ' newly accepted by the §2.4 slope rule (main refused them oblique)', diff.length === 0, diff.length + ' differ; slope-new: ' + [...new Set(slopeNew)].join(', ') + (diff.length ? ': ' + diff.slice(0, 5).join(' | ') : ''));
  // B3 the grep: no own stretch / count arithmetic, the engine called
  const src = fs.readFileSync(NEWP, 'utf8'), own = ['Math.floor(span / R.P', 'size - ax.ext', 'c * R.P', 'd = size -'].filter(x => src.indexOf(x) >= 0), calls = ['.SPAN(', '.REPEAT('].filter(x => src.indexOf(x) >= 0);
  ok('B3 family_flex.js keeps no stretch / count arithmetic (' + ['Math.floor(span / R.P', 'size - ax.ext', 'c * R.P', 'd = size -'].join(', ') + ') and calls SPAN + REPEAT', own.length === 0 && calls.length === 2, 'own=' + JSON.stringify(own) + ' calls=' + JSON.stringify(calls));
  console.log('§FB SUMMARY ' + pass + ' PASS / ' + fail + ' FAIL / ' + inc + ' INCONCLUSIVE');
  process.exit(fail || inc ? 1 : 0);
})();
