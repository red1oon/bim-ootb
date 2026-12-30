#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-FAMILY-YELLOW, node part (prompts/SPEC_PARAMETRIC_FAMILY.md §2.5). Read the log after every run; an exit code is not evidence.
 * ISSUE: "a part's resize rule is guessed from its shape and shown as a fact: the user cannot see which part of it is evidence and which is a guess,
 * nor switch a guess". Population = the public residents' OWN meshes (buildings/ and modeller/ *_extracted.db): Duplex, Clinic, Hospital, HHS, SampleCastle.
 * The rule = modeller/family_flex.js + modeller/family_ladder.js (FF_PATH / FL_PATH judge another build). A claim that judged nothing = INCONCLUSIVE.
 *   Y1  every rule of every door / window / railing / furniture mesh carries one of the levels and a non-empty basis (count printed)
 *   Y2  regression: Duplex 0762 → 0864 (§0.1 F6) is SIBLING-confirmed on w; its flexed w planes = the 0864's [0, 0.076, 0.940, 1.016]
 *   Y3  levels decide yellow: the 0813 glass door's w stretch → DEFAULT (3 interior bands, yellow); the 0762 w → SIBLING with its sibling, SHAPE without
 *   Y4  IFC rung (SampleCastle, the one resident whose lining facts are filled): kept bands vs LiningThickness → IFC where they agree, logged where not
 *   Y5  switch maths: the glass door with the LEFT STILE as the SPAN band, w + 0.2 → the left stile +0.2, the glass and right stile unchanged; Clinic's
 *       level rail `fixed` at w + 0.5 → 13 pieces evenly spaced; `maxgap` with the guard convention → every clear gap < its sphere
 *   Y6  conventions load with their citations; FALSIFIER: one row's source removed → that row refused, the other loads
 *   Y7  census §2.3: held-out sibling score per resident / class / level, printed from §FAMILY-SCORE lines (judged: non-empty)
 *   Y8  slope §2.4: Clinic's ramp guard rail w + 1.0 → posts on the slope at the source 3-D step, n = ⌊span'/P⌋ + 1, every sloped pipe one straight
 *       member, the low end unchanged; the Duplex 1100 mm guard rail still refused family-oblique-band naming two directions
 * usage: IFC_JSON=<family_ifc_census.py --json output> node modeller/tests/witness_family_yellow.js > log 2>&1
 */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const FF = require(process.env.FF_PATH ? path.resolve(process.env.FF_PATH) : '../family_flex.js');
let FL = null; try { FL = require(process.env.FL_PATH ? path.resolve(process.env.FL_PATH) : '../family_ladder.js'); } catch (e) { FL = null; }
const CONV_PATH = path.join(__dirname, '..', 'family_conventions.json');
const IFC_JSON = process.env.IFC_JSON || path.join(os.homedir(), '.cache', 'author_feas', 'designer', 'yellow', 'family_ifc.json');
const DB = { Duplex: 'buildings/Duplex_extracted.db', Clinic: 'buildings/Clinic_extracted.db', Hospital: 'buildings/Hospital_extracted.db', HHS: 'buildings/HHS_Office_Federated_extracted.db', SampleCastle: 'modeller/SampleCastle_extracted.db' };
const find = rel => [path.join(__dirname, '..', '..', rel), path.join(os.homedir(), 'bim-ootb', rel)].find(p => fs.existsSync(p) && fs.statSync(p).size > 0);
const initSqlJs = require([path.join(__dirname, '..', '..', 'node_modules', 'sql.js'), path.join(os.homedir(), 'bim-compiler', 'node_modules', 'sql.js')].find(p => fs.existsSync(p)));
let pass = 0, fail = 0, inc = 0;
const ok = (name, c, why) => { if (c) pass++; else fail++; console.log('§FY ' + (c ? 'PASS' : 'FAIL') + ' ' + name + ' — ' + why); };
const INC = (name, why) => { inc++; console.log('§FY INCONCLUSIVE ' + name + ' — ' + why); };
const arr = (vb, fb) => [new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + vb.byteLength)), new Uint32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.byteLength))];
const planes = (p, k) => { const a = []; for (let i = k; i < p.length; i += 3) a.push(p[i]); a.sort((x, y) => x - y); const o = []; for (const v of a) if (!o.length || v - o[o.length - 1] > 1e-4) o.push(v); const m = o[0]; return o.map(v => Math.round((v - m) * 1e4) / 1e4); };
const r4 = v => Math.round(v * 1e4) / 1e4;
const CLASSES = "('IfcDoor','IfcWindow','IfcRailing','IfcFurnishingElement','IfcFurniture')";

(async () => {
  const SQL = await initSqlJs(), dbs = {};
  for (const [B, rel] of Object.entries(DB)) { const f = find(rel); if (f) { dbs[B] = new SQL.Database(fs.readFileSync(f)); console.log('§FY db ' + B + '=' + f); } else console.log('§FY db ' + B + ' missing'); }
  if (!FL) { INC('ALL', 'family_ladder.js not found (main before §2: no ladder)'); console.log('§FY SUMMARY ' + pass + ' PASS / ' + fail + ' FAIL / ' + (inc) + ' INCONCLUSIVE'); process.exit(1); }
  const conv = FL.loadConventions(JSON.parse(fs.readFileSync(CONV_PATH, 'utf8')));
  const IFC = fs.existsSync(IFC_JSON) ? JSON.parse(fs.readFileSync(IFC_JSON, 'utf8')) : null;
  const meshOf = (B, h) => { const r = dbs[B].exec("select vertices, faces from component_geometries where geometry_hash='" + h + "'")[0]; return r ? arr(...r.values[0]) : null; };
  const rows = B => { const R = dbs[B] && dbs[B].exec(`select m.guid, m.ifc_class, m.element_name, i.geometry_hash from elements_meta m join element_instances i using(guid) where m.ifc_class in ${CLASSES} and i.geometry_hash is not null order by m.ifc_class, m.element_name, i.geometry_hash`)[0]; return R ? R.values : []; };
  const planCache = new Map(), planOf = (B, h) => { const k = B + h; if (!planCache.has(k)) { const m = meshOf(B, h); planCache.set(k, m ? FF.analyse(m[0], m[1]) : null); } return planCache.get(k); };

  // ═════ Y1 every rule carries a level and a basis ═════
  { let parts = 0, rules = 0, bad = [], byLevel = {};
    for (const B of ['Duplex', 'Clinic']) { const seen = new Set(); for (const [guid, cls, name, h] of rows(B)) { if (seen.has(h)) continue; seen.add(h); const A = planOf(B, h); if (!A) continue; parts++;
      const L = FL.ladder(A, { cls, hash: h, conventions: conv }); L.rules.forEach(R => { rules++; byLevel[R.level] = (byLevel[R.level] || 0) + 1; if (FL.LEVELS.indexOf(R.level) < 0 || !R.basis) bad.push(h + ' ' + R.key); });
      if (parts <= 2) L.log.forEach(l => console.log(l)); } }
    console.log('§FY Y1 parts=' + parts + ' rules=' + rules + ' byLevel=' + JSON.stringify(byLevel));
    if (!rules) INC('Y1', 'no rule judged'); else ok('Y1 every rule of ' + parts + ' Duplex / Clinic parts carries a level and a basis (' + rules + ' rules)', bad.length === 0, bad.length + ' without: ' + bad.slice(0, 3).join(', ')); }

  // ═════ Y2 / Y3 Duplex doors ═════
  const firstHash = (B, like) => { const r = dbs[B] && dbs[B].exec(`select i.geometry_hash from elements_meta m join element_instances i using(guid) where m.element_name like '${like}%' order by i.geometry_hash limit 1`)[0]; return r ? r.values[0][0] : null; };
  const h762 = firstHash('Duplex', 'M_Single-Flush:0762'), h864 = firstHash('Duplex', 'M_Single-Flush:0864'), hG = firstHash('Duplex', 'M_Single-Glass');
  if (!h762 || !h864 || !hG) INC('Y2 / Y3', 'Duplex doors not found');
  else {
    const A = planOf('Duplex', h762), S = planOf('Duplex', h864), G = planOf('Duplex', hG);
    const L1 = FL.ladder(A, { cls: 'IfcDoor', hash: h762, siblings: [{ hash: h864, plan: S }], conventions: conv }), w1 = L1.rules.find(r => r.key === 'w.stretch');
    const F = FF.flex(A._p, A, { w: S.axes.w.ext }, A._ix), pw = planes(F.positions, A.axes.w.k);
    console.log('§FY Y2 ' + L1.log.find(l => / role=w kind=stretch /.test(l)) + ' | flexed w planes ' + JSON.stringify(pw));
    ok('Y2 the 0762 → 0864 rule is SIBLING-confirmed on w and its flexed planes are F6\'s [0, 0.076, 0.94, 1.016]', w1 && w1.level === 'SIBLING' && JSON.stringify(pw) === JSON.stringify([0, 0.076, 0.94, 1.016]), w1 && w1.level + ' ' + JSON.stringify(pw));
    const L0 = FL.ladder(A, { cls: 'IfcDoor', hash: h762, conventions: conv }), w0 = L0.rules.find(r => r.key === 'w.stretch');
    const LG = FL.ladder(G, { cls: 'IfcDoor', hash: hG, conventions: conv }), wg = LG.rules.find(r => r.key === 'w.stretch');
    console.log('§FY Y3 ' + LG.log.find(l => / role=w kind=stretch /.test(l)));
    ok('Y3 the glass door\'s w stretch is DEFAULT (yellow, ' + (wg ? wg.options.length : 0) + ' bands to switch to); the 0762 w is SIBLING with its sibling, SHAPE without', wg && wg.level === 'DEFAULT' && wg.yellow && w0 && w0.level === 'SHAPE' && !w0.yellow && w1 && w1.level === 'SIBLING',
      JSON.stringify({ glass: wg && [wg.level, wg.yellow], d762: w0 && w0.level }));
    // ═════ Y5 switch maths ═════
    const GL = FF.withRule(G, { w: { band: [0.076, 0.178] } }), FG = GL.error ? null : FF.flex(G._p, GL, { w: G.axes.w.ext + 0.2 }, G._ix), pg = FG ? planes(FG.positions, G.axes.w.k) : null, p0 = planes(G._p, G.axes.w.k);
    const bands = P => P.slice(1).map((v, i) => r4(v - P[i]));
    console.log('§FY Y5 glass w bands ' + JSON.stringify(bands(p0)) + ' → (left stile SPAN, w + 0.2) ' + JSON.stringify(pg && bands(pg)));
    const b0 = bands(p0), b1 = pg ? bands(pg) : [];
    ok('Y5a the left stile as the SPAN band, w + 0.2 → the left stile +0.2, every other band unchanged', b1.length === b0.length && r4(b1[1] - b0[1]) === 0.2 && b1.every((v, i) => i === 1 || v === b0[i]), JSON.stringify({ b0, b1 }));
  }
  const hRail = '568e0565501c07fa', AR = dbs.Clinic ? planOf('Clinic', hRail) : null;
  if (!AR || !AR.axes.w.runs) INC('Y5b / Y5c', 'Clinic level rail not found');
  else {
    const R0 = AR.axes.w.runs[0], FX = FF.withRule(AR, { w: { count: 'fixed' } }), FR = FF.flex(AR._p, FX, { w: AR.axes.w.ext + 0.5 }, AR._ix), cf = FR.counts[0];
    const gov = FL.conventionFor(conv, 'IfcRailing', 'count.maxgap'), MX = FF.withRule(AR, { w: { count: 'maxgap', G: gov && gov.G } }), FM = FF.flex(AR._p, MX, { w: AR.axes.w.ext }, AR._ix), cm = FM.counts[0];
    const gapF = cf.P - R0.e, gapM = cm.P - R0.e;
    console.log('§FY Y5 rail fixed ' + JSON.stringify(cf) + ' | maxgap ' + JSON.stringify(cm) + ' sphere=' + (gov && gov.G) + ' source clear gap=' + r4(R0.P - R0.e));
    ok('Y5b `fixed` at w + 0.5 → the source 13 pieces, the pitch stretched evenly (' + r4(cf.P) + ')', cf.n === R0.n && Math.abs(cf.P * (cf.n - 1) - (R0.last - R0.first + 0.5)) <= 1e-4, JSON.stringify(cf));
    ok('Y5c `maxgap` with the governing guard convention (' + (gov && gov.gov.id) + ', ' + (gov && gov.G) + ' m) → clear gap ' + r4(gapM) + ' < ' + (gov && gov.G) + ' (the source\'s ' + r4(R0.P - R0.e) + ' is not)', !!gov && gapM < gov.G && cm.n > R0.n, JSON.stringify(cm));
  }

  // ═════ Y4 IFC rung ═════
  if (!IFC || !IFC.SampleCastle || !dbs.SampleCastle) INC('Y4', 'no IFC facts json (' + IFC_JSON + ') or no SampleCastle db');
  else { let n = 0, agree = 0, disagree = 0, ex = null;
    for (const [guid, cls, name, h] of rows('SampleCastle')) { const I = IFC.SampleCastle[guid]; if (!I || I.lining_thickness == null || cls !== 'IfcDoor') continue; const A = planOf('SampleCastle', h); if (!A || !A.axes.w.ok) continue; n++;
      const L = FL.ladder(A, { cls, hash: h, ifc: I, conventions: conv }), k = L.rules.find(r => r.key === 'w.kept'); if (k.level === 'IFC') { agree++; if (!ex) ex = L.log.find(l => / kind=kept /.test(l)); } else disagree++; }
    console.log('§FY Y4 SampleCastle doors with LiningThickness and an accepted w: ' + n + ' · IFC-confirmed ' + agree + ' · ifc disagrees ' + disagree + ' | ' + (ex || ''));
    if (!n) INC('Y4', 'no SampleCastle door with lining facts and an accepted w'); else ok('Y4 the IFC rung fires on stated lining facts: ' + agree + ' of ' + n + ' doors IFC-confirmed, ' + disagree + ' logged as disagreeing', agree > 0 && agree + disagree === n, agree + '/' + n); }

  // ═════ Y6 conventions ═════
  { const J = JSON.parse(fs.readFileSync(CONV_PATH, 'utf8')), C1 = FL.loadConventions(J), J2 = JSON.parse(JSON.stringify(J)); delete J2.rows[0].source; const C2 = FL.loadConventions(J2);
    console.log('§FY Y6 rows=' + C1.rows.map(r => r.id + ' (' + r.source.clause + ')').join('; ') + ' | falsifier: ' + JSON.stringify(C2.refused));
    ok('Y6 every convention row loads with its citation; FALSIFIER: row 1 without its source → refused, row 2 loads', C1.rows.length === J.rows.length && !C1.refused.length && C2.refused.length === 1 && C2.refused[0].id === J.rows[0].id && C2.rows.length === J.rows.length - 1, JSON.stringify({ ok: C1.rows.length, refusedAfter: C2.refused })); }

  // ═════ Y7 census §2.3 ═════
  { const T = {};
    for (const B of Object.keys(dbs)) {
      const groups = new Map(); for (const [guid, cls, name, h] of rows(B)) { const key = FL.designKey(cls, name); if (!groups.has(key)) groups.set(key, new Set()); groups.get(key).add(h); }
      for (const [key, hs] of groups) {
        const sizes = new Map(); for (const h of hs) { const A = planOf(B, h); if (!A) continue; const sk = Math.round(A.axes.w.ext * 1000) + 'x' + Math.round(A.axes.h.ext * 1000); if (!sizes.has(sk)) sizes.set(sk, { h, A }); }
        if (sizes.size < 2) continue;
        const S = [...sizes.values()], cls = key.split('|')[0]; let holds = true;
        for (let i = 0; i < S.length; i++) for (let j = 0; j < S.length; j++) { if (i === j) continue;
          const a = S[i], b = S[j], tgt = {}; ['w', 'h'].forEach(r => { if (Math.abs(a.A.axes[r].ext - b.A.axes[r].ext) > 1e-3) tgt[r] = b.A.axes[r].ext; }); if (!Object.keys(tgt).length) continue;
          const L = FL.ladder(a.A, { cls, hash: a.h, conventions: conv }), lev = Object.keys(tgt).map(r => { const x = L.rules.find(q => q.role === r && (q.kind === 'stretch' || q.kind === 'slope' || q.kind === 'refused')); return x ? x.level : '?'; });
          const level = lev.indexOf('DEFAULT') >= 0 ? 'DEFAULT' : lev.indexOf('SHAPE') >= 0 ? 'SHAPE' : lev[0];
          let verdict = 'MATCH'; const bad = Object.keys(tgt).map(r => FF.check(a.A, r, tgt[r])).find(Boolean);
          if (bad) verdict = 'REFUSED'; else { const FX = FF.flex(a.A._p, a.A, tgt, a.A._ix); for (const r of Object.keys(tgt)) { const pa = planes(FX.positions, a.A.roles[r]), pb = planes(b.A._p, b.A.roles[r]); if (pa.length !== pb.length || pa.some((v, q) => Math.abs(v - pb[q]) > 1e-4)) verdict = 'MISMATCH'; } }
          if (verdict !== 'MATCH') holds = false;
          const k2 = B + '|' + cls + '|' + (verdict === 'REFUSED' ? 'refused' : level); T[k2] = T[k2] || { MATCH: 0, MISMATCH: 0, REFUSED: 0, designs: new Set(), holds: new Set() }; T[k2][verdict]++; T[k2].designs.add(key); if (holds) T[k2].holds.add(key); else T[k2].holds.delete(key);
        }
      }
    }
    const keys = Object.keys(T).sort(); keys.forEach(k => { const x = T[k]; console.log('§FAMILY-SCORE ' + k.replace(/\|/g, ' ') + ' designs=' + x.designs.size + ' holds=' + x.holds.size + ' pairs MATCH=' + x.MATCH + ' MISMATCH=' + x.MISMATCH + ' REFUSED=' + x.REFUSED); });
    if (!keys.length) INC('Y7', 'no design with two sizes'); else ok('Y7 the census §2.3 is printed (' + keys.length + ' resident / class / level rows)', true, ''); }

  // ═════ Y8 slope ═════
  const hRamp = 'c58c7bd054600ff5', AP = dbs.Clinic ? planOf('Clinic', hRamp) : null;
  if (!AP) INC('Y8', 'Clinic ramp rail not found');
  else if (!AP.axes.w.ok || !AP.axes.w.slope) ok('Y8 Clinic ramp rail takes the slope rule', false, AP.axes.w.reason + ' ' + AP.axes.w.why);
  else {
    const ax = AP.axes.w, k = ax.k, R0 = ax.runs[0], v = ax.slope.v, FX = FF.flex(AP._p, AP, { w: ax.ext + 1.0 }, AP._ix), c = FX.counts[0];
    const want = Math.floor((R0.last - R0.first + 1.0) / R0.P + 1e-4 / R0.P) + 1;
    // the run in the result: pieces of the template's size whose min corners step by the source 3-D step from the first
    const PC = FF.piecesOf(FX.positions, FX.indices), dims = R0.piece, run = PC.pcs.filter(P => [0, 1, 2].every(a => Math.abs((P.b[2 * a + 1] - P.b[2 * a]) - dims[a]) <= 1e-4)).sort((a, b) => a.b[2 * k] - b.b[2 * k]);
    const st = run.slice(1).map((P, i) => [0, 1, 2].map(a => P.b[2 * a] - run[i].b[2 * a])), onStep = st.filter(s => s.every((x, a) => Math.abs(x - R0.step[a]) <= 1e-4)).length;
    // each sloped pipe stays one straight member: its vertices' components ACROSS v are the same set before and after
    const across = (p, verts) => new Set(verts.map(i => { const x = [p[3 * i], p[3 * i + 1], p[3 * i + 2]], t = x[0] * v[0] + x[1] * v[1] + x[2] * v[2]; return [0, 1, 2].map(a => Math.round((x[a] - t * v[a]) * 1e4)).join(','); }));
    const P0 = FF.piecesOf(AP._p, AP._ix).pcs.filter(P => P.b[2 * k] < ax.s && P.b[2 * k + 1] > ax.s), P1 = PC.pcs.filter(P => P.verts.length > 100);
    let straight = 0; P0.forEach(P => { const s0 = across(AP._p, P.verts), m = P1.find(Q => Q.verts.length === P.verts.length && [...across(FX.positions, Q.verts)].every(x => s0.has(x)) && across(FX.positions, Q.verts).size === s0.size); if (m) straight++; });
    const b0 = FF.bboxOf(AP._p), b1 = FX.bbox, lowKept = Math.abs(b0[2 * k] - b1[2 * k]) <= 1e-5 && Math.abs(b0[4] - b1[4]) <= 1e-5;
    console.log('§FY Y8 ramp v=' + v.map(x => x.toFixed(4)) + ' run ' + R0.n + ' → ' + c.n + ' (want ' + want + ') on-step ' + onStep + '/' + Math.max(0, run.length - 1) + ' straight members ' + straight + '/' + P0.length + ' bbox ' + b0.map(r4) + ' → ' + b1.map(r4));
    ok('Y8a Clinic ramp rail w + 1.0 → ' + want + ' posts on the slope at the source 3-D step', c.n === want && onStep >= c.n - 1, JSON.stringify({ n: c.n, want, onStep }));
    ok('Y8b every sloped pipe is still one straight member (' + P0.length + '), the low end unchanged', P0.length > 0 && straight === P0.length && lowKept, JSON.stringify({ straight, of: P0.length, lowKept }));
  }
  const hDG = '23004e9317d43ff8', AD = dbs.Duplex ? planOf('Duplex', hDG) : null;
  if (!AD) INC('Y8c', 'Duplex guard rail not found');
  else ok('Y8c the Duplex 1100 mm guard rail stays refused family-oblique-band, naming two directions', !AD.axes.w.ok && AD.axes.w.reason === 'family-oblique-band' && (AD.axes.w.why.match(/run along \(/g) || []).length + (AD.axes.w.why.match(/along \(/g) || []).length >= 2, AD.axes.w.why);
  console.log('§FY SUMMARY ' + pass + ' PASS / ' + fail + ' FAIL / ' + inc + ' INCONCLUSIVE');
  process.exit(fail || inc ? 1 : 0);
})();
