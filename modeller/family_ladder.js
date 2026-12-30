// SPDX-License-Identifier: MIT
// family_ladder.js — §2 THE YELLOW LADDER (prompts/SPEC_PARAMETRIC_FAMILY.md §2 — Witness: W-FAMILY-YELLOW). Read the log after every run.
// The geometry of a family's resize rule is family_flex.js's (stretch band, kept bands, count runs, slope); THIS file says where each rule comes
// from, best first: SIBLING (the model's own other size of the same design confirms it, F6's metric) · IFC (the part's IFC lining data confirms
// its kept bands) · SHAPE (the mesh leaves no alternative) · CONVENTION (a cited row of family_conventions.json) · DEFAULT (the class-blind
// rule's own choice) — and CHOSEN once the user switched it. DEFAULT and CONVENTION are YELLOW. The rows go through the 2D importer's own
// register (Dxf2Prep.Defaults: stated / default / chosen), so the yellow model is ONE implementation. Pure: no THREE, no DOM.
// TRIPLE-EXPORT, the wall_geom.js pattern.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.FamilyLadder = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LEVELS = ['SIBLING', 'IFC', 'SHAPE', 'CONVENTION', 'DEFAULT', 'CHOSEN'], YELLOW = { CONVENTION: 1, DEFAULT: 1 };
  var PLANE_TOL = 1e-4, IFC_TOL = 1e-3;
  function FF() { return (typeof self !== 'undefined' && self.FamilyFlex) || (typeof require === 'function' ? require('./family_flex.js') : null); }
  function Prep() { return (typeof self !== 'undefined' && self.Dxf2Prep) || (typeof require === 'function' ? (function () { try { return require('./dxf2prep.js'); } catch (e) { return null; } })() : null); }
  function f4(v) { return (Math.round(v * 1e4) / 1e4).toString(); }

  // ── conventions: no citation, no row ──────────────────────────────────────────────────────────────────────────────────────────────────────
  function loadConventions(json) {
    var rows = [], refused = [];
    ((json && json.rows) || []).forEach(function (r) {
      var s = r && r.source, miss = ['standard', 'clause', 'url', 'quote'].filter(function (k) { return !(s && typeof s[k] === 'string' && s[k].trim()); });
      if (!r || !r.id || !r.class || !r.applies || !r.value) miss.push('id/class/applies/value');
      if (s && s.url && !/^https:\/\//.test(s.url)) miss.push('url (https)');
      if (miss.length) { refused.push({ id: r && r.id, why: 'no ' + miss.join(', ') }); return; }
      rows.push(r);
    });
    return { rows: rows, refused: refused };
  }
  // the rows of one class for one use; the governing one = the most restrictive (the smallest sphere satisfies every row)
  function conventionFor(conv, cls, applies) {
    var rows = ((conv && conv.rows) || []).filter(function (r) { return r.class === cls && r.applies === applies; });
    if (!rows.length) return null;
    rows.sort(function (a, b) { return a.value.sphere - b.value.sphere; });
    return { G: rows[0].value.sphere, gov: rows[0], all: rows };
  }

  // ── the design key (the model's own name for a design) ────────────────────────────────────────────────────────────────────────────────────
  function designKey(cls, name) { return (cls || '') + '|' + String(name || '').split(':')[0]; }

  // the planes of one axis from its min face (1e-4 apart = one plane)
  function planesOf(p, k) { var a = []; for (var i = k; i < p.length; i += 3) a.push(p[i]); a.sort(function (x, y) { return x - y; }); var o = []; for (var j = 0; j < a.length; j++) if (!o.length || a[j] - o[o.length - 1] > PLANE_TOL) o.push(a[j]); var m = o[0]; return o.map(function (v) { return v - m; }); }
  // F6's metric: this plan flexed to the sibling's extent on role r has the sibling's planes on r → {match, err, why}
  function siblingCheck(plan, r, sib) {
    var F = FF(), ax = plan.axes[r], sx = sib.plan.axes[r]; if (!ax || !sx) return null;
    if (Math.abs(ax.ext - sx.ext) <= 1e-3) return null;                 // same size on r: says nothing about r
    var size = {}; size[r] = sx.ext;
    var bad = F.check(plan, r, sx.ext); if (bad) return { match: false, why: 'refused at its size: ' + bad.reason };
    var FX = F.flex(plan._p, plan, size, plan._ix), pa = planesOf(FX.positions, ax.k), pb = planesOf(sib.plan._p, sx.k);
    if (pa.length !== pb.length) return { match: false, why: pa.length + ' planes vs ' + pb.length, flexed: FX };
    var err = 0; for (var i = 0; i < pa.length; i++) err = Math.max(err, Math.abs(pa[i] - pb[i]));
    return { match: err <= PLANE_TOL, err: err, why: err <= PLANE_TOL ? 'planes equal (max Δ ' + err.toExponential(1) + ')' : 'planes differ by ' + f4(err), flexed: FX };
  }

  // ladder(plan, ctx) → {rules:[{key, role, kind, level, yellow, text, value, basis, path, options}], rows (Dxf2Prep register rows), log:[§lines]}
  //   ctx: {cls, name, hash, siblings:[{hash, plan}], ifc:{overall_width, overall_height, lining_thickness, threshold_thickness}|null,
  //         conventions (loadConventions result), chosen:{'rule.w.band':[lo,hi], 'rule.w.count':'fixed'…}}
  function ladder(plan, ctx) {
    ctx = ctx || {}; var F = FF(), rules = [], log = [], chosen = ctx.chosen || {}, sibs = ctx.siblings || [], ifc = ctx.ifc || null;
    var tag = '§FAMILY-RULE hash=' + (ctx.hash || '?');
    ['w', 'h'].forEach(function (r) {
      var ax = plan.axes[r]; if (!ax) return;
      if (!ax.ok) { rules.push({ key: r + '.refused', role: r, kind: 'refused', level: 'SHAPE', text: r + ' is not a parameter (' + ax.reason + ')', value: ax.reason, basis: 'measured on the mesh: ' + (ax.why || ax.reason) }); return; }
      var mn = plan.bbox[2 * ax.k], mx = plan.bbox[2 * ax.k + 1], lo = ax.lo - mn, hi = ax.hi - mn;
      // the siblings that say something about r
      var S = sibs.map(function (s) { var c = siblingCheck(plan, r, s); return c ? Object.assign({ hash: s.hash, ext: s.plan.axes[r].ext, plan: s.plan }, c) : null; }).filter(Boolean);
      var sOk = S.filter(function (x) { return x.match; }), sNo = S.filter(function (x) { return !x.match; });
      var sibLevel = sOk.length && !sNo.length, sibText = S.length ? S.map(function (x) { return 'sibling ' + x.hash + ' (' + r + ' ' + f4(x.ext) + '): ' + x.why; }).join('; ') : 'no other size of this design in the model';
      // IFC: the stated lining facts vs the measured kept bands
      var ifcOk = false, ifcText = '';
      if (ifc) {
        var ov = r === 'w' ? ifc.overall_width : ifc.overall_height;
        if (ov != null) ifcText += 'IFC Overall' + (r === 'w' ? 'Width ' : 'Height ') + f4(ov) + (Math.abs(ov - ax.ext) <= IFC_TOL ? ' = ' : ' ≠ ') + 'the mesh ' + f4(ax.ext) + '; ';
        var lt = ifc.lining_thickness;
        if (lt != null) {
          var want = r === 'w' ? [lt, lt] : [ifc.threshold_thickness != null ? ifc.threshold_thickness : 0, lt], got = [lo, mx - mn - hi];
          ifcOk = Math.abs(got[0] - want[0]) <= IFC_TOL && Math.abs(got[1] - want[1]) <= IFC_TOL;
          ifcText += 'IFC lining ' + (r === 'w' ? 'jambs ' : 'sill / head ') + want.map(f4).join(' | ') + (ifcOk ? ' = ' : ' ≠ (ifc disagrees) ') + 'kept bands ' + got.map(f4).join(' | ');
        }
      }
      var keptText = 'kept ' + f4(lo) + ' | ' + f4(mx - mn - hi);
      if (ax.slope) {
        var lev = sibLevel ? 'SIBLING' : 'DEFAULT', ch = chosen['rule.' + r + '.band'];
        rules.push({ key: r + '.slope', role: r, kind: 'slope', level: lev, text: r + ' grows along its slope (' + ax.slope.v.map(function (c) { return c.toFixed(3); }).join(', ') + '), the ' + (ax.slope.high ? 'low end kept' : 'centre kept'),
          value: 'slope', basis: 'every one of the ' + ax.slope.crossing + ' faces crossing the plane at ' + f4(ax.s - mn) + ' runs along one direction (§2.4 method); ' + sibText, path: null });
        if (ch) rules[rules.length - 1].note = 'a band switch does not apply to a slope';
      } else {
        var cand = F.candidates(plan, r).filter(function (c) { return c.ok; }), interior = cand.filter(function (c) { return c.interior; }), cur = cand.filter(function (c) { return c.current; })[0];
        var ch2 = chosen['rule.' + r + '.band'], level = ch2 ? 'CHOSEN' : sibLevel ? 'SIBLING' : ifcOk ? 'IFC' : (interior.length === 1 && cur && cur.interior) ? 'SHAPE' : 'DEFAULT';
        var why = level === 'SHAPE' ? 'the one interior band whose crossing faces all run along the axis' : level === 'DEFAULT' ? (interior.length > 1 ? interior.length + ' interior bands' : cand.length + ' bands (none interior)') + ' could take the change: the one through the centre is chosen (§0 rule 2)' : level === 'CHOSEN' ? 'your choice' : '';
        rules.push({ key: r + '.stretch', role: r, kind: 'stretch', level: level, text: r + ' stretches the band ' + f4(lo) + '–' + f4(hi) + ' (' + f4(hi - lo) + ' m)', value: [lo, hi].map(function (v) { return Math.round(v * 1e6) / 1e6; }),
          basis: [why, sibText, ifcText].filter(Boolean).join('; '), path: 'rule.' + r + '.band', options: cand.map(function (c) { return [c.lo, c.hi]; }) });
        rules.push({ key: r + '.kept', role: r, kind: 'kept', level: sibLevel ? 'SIBLING' : ifcOk ? 'IFC' : 'SHAPE', text: r + ' ' + keptText, value: [lo, mx - mn - hi].map(function (v) { return Math.round(v * 1e6) / 1e6; }),
          basis: ['measured on the mesh (§0 bands)', sibText, ifcText].filter(Boolean).join('; ') });
      }
      (ax.runs || []).forEach(function (R, i) {
        var conv = conventionFor(ctx.conventions, ctx.cls, 'count.maxgap'), gap = R.P - R.e, mode = chosen['rule.' + r + '.count'] || 'pitch';
        // a sibling with a run says whether the count follows: the count this rule lays at the sibling's extent = the sibling's own
        var sc = S.filter(function (x) { return x.flexed && x.plan.axes[r].runs && x.plan.axes[r].runs[i]; }).map(function (x) {
          var SR = x.plan.axes[r].runs[i], got = x.flexed.counts ? x.flexed.counts[i] : null;
          return { hash: x.hash, ok: !!got && got.n === SR.n && Math.abs(SR.P - R.P) <= PLANE_TOL, why: 'sibling ' + x.hash + ' holds ' + SR.n + ' at ' + f4(SR.P) + ', the rule lays ' + (got ? got.n : '?') };
        });
        var lev = mode === 'maxgap' ? 'CONVENTION' : mode !== 'pitch' ? 'CHOSEN' : (sc.length && sc.every(function (x) { return x.ok; })) ? 'SIBLING' : 'SHAPE';
        var cText = conv ? 'clear gap ' + f4(gap) + ' m ' + (gap < conv.G ? '<' : '≥') + ' ' + conv.G + ' (' + conv.gov.source.standard.split(',')[0] + ', ' + conv.gov.source.clause + ')' + (conv.all.length > 1 ? '; ' + conv.all.slice(1).map(function (x) { return x.value.sphere + ' (' + x.source.clause + ')'; }).join('; ') : '') : 'no convention for ' + (ctx.cls || 'this class');
        rules.push({ key: r + '.count.' + i, role: r, kind: 'count', level: lev, text: R.n + ' repeated pieces at ' + f4(R.P) + (R.step ? ' along the slope' : '') + ' · ' + { pitch: 'keep pitch', fixed: 'fixed number', maxgap: 'max gap' }[mode],
          value: mode, basis: ['pitch measured on ' + R.n + ' exact copies (§1)', sc.map(function (x) { return x.why; }).join('; '), cText].filter(Boolean).join('; '),
          path: 'rule.' + r + '.count', options: ['pitch', 'fixed'].concat(conv ? ['maxgap'] : []), G: conv ? conv.G : null });
      });
    });
    rules.forEach(function (R) { R.yellow = !!YELLOW[R.level]; log.push(tag + ' role=' + R.role + ' kind=' + R.kind + ' level=' + R.level + ' value=' + JSON.stringify(R.value) + ' basis=' + R.basis); });
    // the 2D importer's register (one yellow model): evidence = stated, a guess = assume (yellow), a switch = override (chosen)
    var P = Prep(), rows = null;
    if (P && P.Defaults) {
      var D = P.Defaults();
      rules.forEach(function (R) {
        var v = JSON.stringify(R.value);
        if (R.level === 'CHOSEN') { D.assume(R.key, v, R.basis, (R.options || []).map(function (o) { return JSON.stringify(o); })); D.override(R.key, v); }
        else if (R.yellow) D.assume(R.key, v, R.level + ': ' + R.basis, (R.options || []).map(function (o) { return JSON.stringify(o); }));
        else D.stated(R.key, v, R.level + ': ' + R.basis);
      });
      rows = D.rows();
    }
    return { rules: rules, rows: rows, log: log };
  }
  // the rule a plan is flexed with, from the chosen switches (+ the convention's sphere for maxgap): {w: {band, count, G}, h: {…}} | null
  function ruleOf(chosen, plan, conv, cls) {
    var out = null;
    ['w', 'h'].forEach(function (r) {
      var b = chosen && chosen['rule.' + r + '.band'], c = chosen && chosen['rule.' + r + '.count'];
      if (b == null && c == null) return; out = out || {}; out[r] = {};
      if (b != null) out[r].band = b;
      if (c != null) { out[r].count = c; if (c === 'maxgap') { var cv = conventionFor(conv, cls, 'count.maxgap'); if (cv) out[r].G = cv.G; } }
    });
    return out;
  }
  return { ladder: ladder, loadConventions: loadConventions, conventionFor: conventionFor, designKey: designKey, siblingCheck: siblingCheck, ruleOf: ruleOf, LEVELS: LEVELS, YELLOW: YELLOW };
});
