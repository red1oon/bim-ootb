// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ids_check.js - check an IFC model against a user's IDS 1.0 file (buildingSMART Information Delivery Specification), in the browser or in node. PURE (UMD, window.IdsCheck).
// Implementing bim-ootb prompts/SPEC_COORDINATION.md §C3 - Witness: W-IDS-APP (modeller/tests/witness_ids_app.js). The oracle is ifctester (IfcOpenShell), run at dev time on the
// same IFC + IDS; the semantics below follow its documented behaviour facet by facet (ifctester/facet.py, ids.py 0.9.0), so a verdict here is the verdict there.
// Facets CHECKED: entity (name + predefinedType), attribute, property (single / enumerated value; dataType; inherited from the type), classification (value + system, inherited
//   from the type and up the reference chain), material (presence + value), partOf (IFCRELAGGREGATES, IFCRELCONTAINEDINSPATIALSTRUCTURE). Anything else is reported per
//   requirement as "not checked" (counted and shown, never a pass): a specification whose applicability has no entity facet, a property kind or unit conversion not handled,
//   an XSD pattern construct JavaScript cannot read the same way (\i \c \p{Is..}), other partOf relations.
// The XML is read by the ONE XML reader (pdf/invoice_xml.js xmlTree, passed in or found at call time). The model is read through web-ifc (passed in: api + modelID + the WebIFC
// constants), never parsed here.
// API: parse(xmlText, opts?:{xmlTree}) -> { info:{title,...}, specs:[Spec] }   check(ids, model) -> Report   modelOf(api, modelID, WebIFC) -> model accessor
//   Report = { specs:[{ name, ifcVersion, usage, applicable:[guid], status:'pass'|'fail'|'incomplete', requirements:[{ idx, facet, text, verdict:'pass'|'fail'|'not checked',
//              failed:[guid], notChecked:[guid], why }] }], counts:{ specs, applicable, reqs, pass, fail, notChecked } }
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.IdsCheck = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ── parse ──────────────────────────────────────────────────────────────────────────────────────
  function xmlReader(opts) {
    if (opts && typeof opts.xmlTree === 'function') return opts.xmlTree;
    var g = typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : {});
    if (g.InvoiceXml && g.InvoiceXml.xmlTree) return g.InvoiceXml.xmlTree;
    throw new Error('the XML reader (pdf/invoice_xml.js) is not loaded');
  }
  function kids(n, name) { return ((n && n.c) || []).filter(function (k) { return k.n === name; }); }
  function kid(n, name) { return kids(n, name)[0] || null; }
  function txt(n) { return n ? String(n.t).trim() : null; }
  function idsValue(n) {   // <simpleValue> | <xs:restriction base=..> -> {simple} | {restriction:{base, options}} | null
    if (!n) return null;
    var sv = kid(n, 'simpleValue'); if (sv) return { simple: String(sv.t) };   // ifctester keeps simpleValue text as written
    var r = kid(n, 'restriction'); if (!r) return null;
    var o = {}, unsupported = [];
    (r.c || []).forEach(function (k) {
      if (k.n === 'annotation') return;
      if (k.a.value == null) return;
      if (k.n === 'enumeration' || k.n === 'pattern') (o[k.n] = o[k.n] || []).push(k.a.value);
      else if (/^(length|minLength|maxLength|minInclusive|maxInclusive|minExclusive|maxExclusive)$/.test(k.n)) o[k.n] = k.a.value;
      else unsupported.push(k.n);
    });
    return { restriction: { base: String(r.a.base || 'xs:string').replace(/^.*:/, ''), options: o, unsupported: unsupported } };
  }
  function facetOf(n) {
    var card = n.a.cardinality || 'required';
    if (n.n === 'entity') return { kind: 'entity', name: idsValue(kid(n, 'name')), predefinedType: idsValue(kid(n, 'predefinedType')), cardinality: 'required' };
    if (n.n === 'attribute') return { kind: 'attribute', name: idsValue(kid(n, 'name')), value: idsValue(kid(n, 'value')), cardinality: card };
    if (n.n === 'property') return { kind: 'property', propertySet: idsValue(kid(n, 'propertySet')), baseName: idsValue(kid(n, 'baseName')), value: idsValue(kid(n, 'value')), dataType: n.a.dataType || null, cardinality: card };
    if (n.n === 'classification') return { kind: 'classification', value: idsValue(kid(n, 'value')), system: idsValue(kid(n, 'system')), cardinality: card };
    if (n.n === 'material') return { kind: 'material', value: idsValue(kid(n, 'value')), cardinality: card };
    if (n.n === 'partOf') { var e = kid(n, 'entity'); return { kind: 'partOf', relation: n.a.relation || null, name: e ? idsValue(kid(e, 'name')) : null, predefinedType: e ? idsValue(kid(e, 'predefinedType')) : null, cardinality: card }; }
    return { kind: n.n, unknown: true, cardinality: card };
  }
  function parse(xmlText, opts) {
    var t = xmlReader(opts)(String(xmlText).replace(/^﻿/, ''));
    if (!t || t.n !== 'ids') throw new Error('not an IDS file (no <ids> root)');
    var info = {}; (kid(t, 'info') ? kid(t, 'info').c : []).forEach(function (k) { info[k.n] = txt(k); });
    var specs = kids(kid(t, 'specifications'), 'specification').map(function (s) {
      var ap = kid(s, 'applicability'), rq = kid(s, 'requirements');
      var minO = ap && ap.a.minOccurs != null ? Number(ap.a.minOccurs) : 1, maxO = ap && ap.a.maxOccurs != null ? (ap.a.maxOccurs === 'unbounded' ? Infinity : Number(ap.a.maxOccurs)) : Infinity;
      return { name: s.a.name || '', ifcVersion: s.a.ifcVersion || '', description: s.a.description || '', minOccurs: minO, maxOccurs: maxO,
        applicability: ap ? ap.c.map(facetOf) : [], requirements: rq ? rq.c.map(facetOf) : [] };
    });
    return { info: info, specs: specs };
  }

  // ── values (ifctester Restriction.__eq__, cast_to_value, is_x) ─────────────────────────────────
  // an IFC value read from web-ifc, as ifcopenshell gives it: {v: string|number|boolean|'UNKNOWN', t: 'str'|'int'|'float'|'bool'}
  function castTo(fromStr, like) {   // cast_to_value(from_value, to_value): to the Python type of `like`; int targets cast to float
    if (like.t === 'int' || like.t === 'float') { var f = Number(String(fromStr).trim()); return isNaN(f) || String(fromStr).trim() === '' ? undefined : f; }
    if (like.t === 'bool') { if (fromStr === 'true' || fromStr === '1') return true; if (fromStr === 'false' || fromStr === '0') return false; return undefined; }
    return String(fromStr);
  }
  function isX(value, c) { if (c >= 0) return !(value < c * (1 - 1e-6) || value > c * (1 + 1e-6)); return !(value > c * (1 - 1e-6) || value < c * (1 + 1e-6)); }
  function pyStr(x) { if (x.t === 'bool') return x.v ? 'True' : 'False'; if (x.t === 'float' && Number.isInteger(x.v)) return x.v.toFixed(1); return String(x.v); }
  var UNSAFE_PATTERN = /\\[icIC]|\\p\{Is|\\P\{Is/;
  function restrictionEq(R, x) {   // -> true | false | null (null = this pattern cannot be read the same way here: "not checked")
    if (x == null) return false;
    var o = R.options;
    if (R.unsupported.length) return null;
    if (o.enumeration) { var hit = o.enumeration.some(function (s) { var c = castTo(s, x); return c !== undefined && c === x.v; }); if (!hit) return false; }
    if (o.pattern) {
      if (x.t !== 'str') return false;
      for (var i = 0; i < o.pattern.length; i++) { if (UNSAFE_PATTERN.test(o.pattern[i])) return null; var re; try { re = new RegExp('^(?:' + o.pattern[i] + ')$', 'u'); } catch (e) { return null; } if (!re.test(x.v)) return false; }
    }
    var num = function () { var f = x.t === 'bool' ? NaN : Number(x.v); return f; };
    if (o.length != null && pyStr(x).length !== Number(o.length)) return false;
    if (o.maxLength != null && pyStr(x).length > Number(o.maxLength)) return false;
    if (o.minLength != null && pyStr(x).length < Number(o.minLength)) return false;
    if (o.maxExclusive != null) { if (isNaN(num()) || !(num() < Number(o.maxExclusive))) return false; }
    if (o.maxInclusive != null) { if (isNaN(num()) || !(num() <= Number(o.maxInclusive))) return false; }
    if (o.minExclusive != null) { if (isNaN(num()) || !(num() > Number(o.minExclusive))) return false; }
    if (o.minInclusive != null) { if (isNaN(num()) || !(num() >= Number(o.minInclusive))) return false; }
    return true;
  }
  function valueEq(spec, x) {   // the facet value spec vs one actual value -> true | false | null
    if (x == null) return false;
    if (spec.restriction) return restrictionEq(spec.restriction, x);
    if (x.t === 'str') return x.v === spec.simple;
    var c = castTo(spec.simple, x); if (c === undefined) return false;
    if (x.t === 'float') return isX(x.v, c);
    return x.v === c;
  }
  function nameEq(spec, s) { if (!spec) return true; return spec.restriction ? restrictionEq(spec.restriction, { v: s, t: 'str' }) === true : spec.simple === s; }

  // ── the model, read through web-ifc (indices built once) ──────────────────────────────────────
  var INT_NAMES = /^IFC(INTEGER|COUNTMEASURE|NUMERICMEASURE_INT|TIMESTAMP|DAYINMONTHNUMBER|MONTHINYEARNUMBER|YEARNUMBER|HOURINDAY|MINUTEINHOUR|DIMENSIONCOUNT)$/;
  function modelOf(api, mid, W) {
    var lineCache = {}, classCache = {};
    function line(id) { return lineCache[id] || (lineCache[id] = api.GetLine(mid, id, false)); }
    function cls(id) { if (classCache[id]) return classCache[id]; var c = api.GetNameFromTypeCode(api.GetLineType(mid, id)); return (classCache[id] = String(c || '').toUpperCase()); }
    function ids(code) { var v = api.GetLineIDsWithType(mid, code), out = []; for (var i = 0; i < v.size(); i++) out.push(v.get(i)); return out; }
    function codeOf(upper) { var k = Object.keys(W).filter(function (n) { return n === upper; })[0]; return k ? W[k] : null; }
    var schema = String(api.GetModelSchema(mid) || '').toUpperCase();
    function refs(v) { return (Array.isArray(v) ? v : v ? [v] : []).filter(function (x) { return x && x.type === 5; }).map(function (x) { return x.value; }); }
    // relations, each indexed once
    var typeOf = {}, occOfType = {}, psetsOf = {}, assocOf = {}, aggParent = {}, container = {};
    ids(W.IFCRELDEFINESBYTYPE).forEach(function (r) { var L = line(r), t = refs(L.RelatingType)[0]; refs(L.RelatedObjects).forEach(function (o) { typeOf[o] = t; (occOfType[t] = occOfType[t] || []).push(o); }); });
    ids(W.IFCRELDEFINESBYPROPERTIES).forEach(function (r) { var L = line(r), p = refs(L.RelatingPropertyDefinition)[0]; refs(L.RelatedObjects).forEach(function (o) { (psetsOf[o] = psetsOf[o] || []).push(p); }); });
    [W.IFCRELASSOCIATESCLASSIFICATION, W.IFCRELASSOCIATESMATERIAL].forEach(function (code) { ids(code).forEach(function (r) { var L = line(r); refs(L.RelatedObjects).forEach(function (o) { (assocOf[o] = assocOf[o] || []).push(r); }); }); });
    ids(W.IFCRELAGGREGATES).forEach(function (r) { var L = line(r), p = refs(L.RelatingObject)[0]; refs(L.RelatedObjects).forEach(function (o) { aggParent[o] = p; }); });
    ids(W.IFCRELCONTAINEDINSPATIALSTRUCTURE).forEach(function (r) { var L = line(r), p = refs(L.RelatingStructure)[0]; refs(L.RelatedElements).forEach(function (o) { container[o] = p; }); });
    function val(x) {   // a web-ifc typed value -> {v, t} as ifcopenshell would give it, or null
      if (x == null) return null;
      if (Array.isArray(x)) return null;
      if (x.type === 5) return { ref: x.value };
      if (typeof x.value === 'boolean') return { v: x.value, t: 'bool' };
      if (x.type === 3) { if (x.value === 'U' || x.value === 'UNKNOWN') return { v: 'UNKNOWN', t: 'str', logical: true }; if (x.value === 'T' || x.value === true) return { v: true, t: 'bool' }; if (x.value === 'F' || x.value === false) return { v: false, t: 'bool' }; return { v: String(x.value), t: 'str' }; }
      if (typeof x.value === 'number') return { v: x.value, t: INT_NAMES.test(String(x.name || '').toUpperCase()) ? 'int' : 'float' };
      if (typeof x.value === 'string') return { v: x.value, t: 'str' };
      return null;
    }
    function guid(id) { var L = line(id); return L.GlobalId ? L.GlobalId.value : '#' + id; }
    function predefinedType(id) {   // ifcopenshell.util.element.get_predefined_type
      var L = line(id), p = L.PredefinedType ? val(L.PredefinedType) : null;
      if (p && p.v === 'USERDEFINED') return L.ObjectType ? L.ObjectType.value : (L.ElementType ? L.ElementType.value : (L.ProcessType ? L.ProcessType.value : null));
      if (p && p.v !== 'NOTDEFINED') return p.v;
      var t = typeOf[id];
      if (t != null) { var T = line(t), tp = T.PredefinedType ? val(T.PredefinedType) : null; if (tp && tp.v === 'USERDEFINED') return T.ElementType ? T.ElementType.value : (T.ProcessType ? T.ProcessType.value : null); if (tp) return tp.v; }
      return p ? p.v : null;
    }
    function propsOfDef(defId) {   // one property definition -> {name: {x:{v,t} | list | null, kind, dataType, unsupported, unit}} (get_property_definition)
      var D = line(defId), out = {}, kind = cls(defId);
      var list = kind === 'IFCPROPERTYSET' ? refs(D.HasProperties) : kind === 'IFCELEMENTQUANTITY' ? refs(D.Quantities) : null;
      if (!list) return { name: D.Name ? D.Name.value : null, props: null, kind: kind };
      list.forEach(function (pid) {
        var P = line(pid), pk = cls(pid), name = P.Name ? P.Name.value : null; if (name == null) return;
        if (pk === 'IFCPROPERTYSINGLEVALUE') { var x = val(P.NominalValue); out[name] = { x: x, kind: pk, dataType: P.NominalValue ? String(P.NominalValue.name || '') : null, unit: !!P.Unit }; }
        else if (pk === 'IFCPROPERTYENUMERATEDVALUE') { var ev = (P.EnumerationValues || []).map(val).filter(Boolean); out[name] = { list: ev, kind: pk, dataType: P.EnumerationValues && P.EnumerationValues[0] ? String(P.EnumerationValues[0].name || '') : null }; }
        else if (/^IFCQUANTITY/.test(pk)) { var q = Object.keys(P).filter(function (k) { return /Value$/.test(k) && P[k] && typeof P[k].value === 'number'; })[0]; out[name] = { x: q ? { v: P[q].value, t: 'float' } : null, kind: pk, dataType: null, quantity: true }; }
        else out[name] = { kind: pk, unsupported: true };
      });
      return { name: D.Name ? D.Name.value : null, props: out, kind: kind, id: defId };
    }
    function psets(id) {   // get_psets(element): the type's sets first, the occurrence's merged over them by set name
      var res = {}, add = function (defId) { var d = propsOfDef(defId); if (!d.props || d.name == null) return; res[d.name] = res[d.name] || {}; Object.keys(d.props).forEach(function (k) { res[d.name][k] = d.props[k]; }); };
      var t = typeOf[id]; if (t != null) refs(line(t).HasPropertySets).forEach(add);
      (psetsOf[id] || []).forEach(add);
      return res;
    }
    function classRefs(id, inherit) {   // ifcopenshell.util.classification.get_references (type references overridden per system by the occurrence's)
      var occ = (assocOf[id] || []).filter(function (r) { return cls(r) === 'IFCRELASSOCIATESCLASSIFICATION'; }).map(function (r) { return refs(line(r).RelatingClassification)[0]; }).filter(function (x) { return x != null; });
      var t = inherit !== false ? typeOf[id] : null;
      if (t == null) return occ;
      var tr = classRefs(t, false); if (!tr.length) return occ;
      var by = {}; tr.forEach(function (r) { var s = systemOf(r); (by[s] = by[s] || []).push(r); });
      var byO = {}; occ.forEach(function (r) { var s = systemOf(r); (byO[s] = byO[s] || []).push(r); });
      Object.keys(byO).forEach(function (k) { by[k] = byO[k]; });
      var out = []; Object.keys(by).forEach(function (k) { by[k].forEach(function (r) { if (out.indexOf(r) < 0) out.push(r); }); }); return out;
    }
    function systemOf(r) { var n = 0; while (r != null && n++ < 50) { if (cls(r) === 'IFCCLASSIFICATION') return r; r = refs(line(r).ReferencedSource)[0]; } return null; }
    function inheritedRefs(r) { var out = [], n = 0; while (r != null && n++ < 50 && cls(r) !== 'IFCCLASSIFICATION') { out.push(r); r = refs(line(r).ReferencedSource)[0]; } return out; }
    function material(id) {   // ifcopenshell.util.element.get_material(should_skip_usage=True): the occurrence's, else its type's; a usage gives its set
      var pick = function (o) { var r = (assocOf[o] || []).filter(function (x) { return cls(x) === 'IFCRELASSOCIATESMATERIAL'; })[0]; return r != null ? refs(line(r).RelatingMaterial)[0] : null; };
      var m = pick(id); if (m == null && typeOf[id] != null) m = pick(typeOf[id]);
      if (m == null) return null;
      var k = cls(m);
      if (k === 'IFCMATERIALLAYERSETUSAGE') m = refs(line(m).ForLayerSet)[0];
      else if (k === 'IFCMATERIALPROFILESETUSAGE') m = refs(line(m).ForProfileSet)[0];
      return m;
    }
    function materialNames(m) {
      var k = cls(m), L = line(m), s = function (x) { return x ? x.value : null; }, out = [];
      var matOf = function (id) { if (id == null) return; var M = line(id); out.push(s(M.Name)); out.push(s(M.Category)); };
      if (k === 'IFCMATERIAL') { out.push(s(L.Name)); out.push(s(L.Category)); }
      else if (k === 'IFCMATERIALLIST') refs(L.Materials).forEach(matOf);
      else if (k === 'IFCMATERIALLAYERSET') { out.push(s(L.LayerSetName)); refs(L.MaterialLayers).forEach(function (i) { var I = line(i); out.push(s(I.Name)); out.push(s(I.Category)); matOf(refs(I.Material)[0]); }); }
      else if (k === 'IFCMATERIALPROFILESET') { out.push(s(L.Name)); refs(L.MaterialProfiles).forEach(function (i) { var I = line(i); out.push(s(I.Name)); out.push(s(I.Category)); matOf(refs(I.Material)[0]); }); }
      else if (k === 'IFCMATERIALCONSTITUENTSET') { out.push(s(L.Name)); refs(L.MaterialConstituents).forEach(function (i) { var I = line(i); out.push(s(I.Name)); out.push(s(I.Category)); matOf(refs(I.Material)[0]); }); }
      else return null;
      return out;
    }
    function byClass(upper) {   // Entity.filter: the exact class (no subtypes); IFC2X3 also the occurrences of a type whose class minus TYPE/STYLE is the name
      var code = codeOf(upper), out = code != null ? ids(code) : [];
      if (schema === 'IFC2X3') Object.keys(occOfType).forEach(function (t) { var c = cls(Number(t)); if (/TYPE$|STYLE$/.test(c) && c.replace(/TYPE$/, '').replace(/STYLE$/, '') === upper) occOfType[t].forEach(function (o) { if (out.indexOf(o) < 0) out.push(o); }); });
      return out;
    }
    return { schema: schema, line: line, cls: cls, guid: guid, val: val, typeOf: function (id) { return typeOf[id]; }, predefinedType: predefinedType, psets: psets, classRefs: classRefs,
      systemOf: systemOf, inheritedRefs: inheritedRefs, material: material, materialNames: materialNames, aggParent: function (id) { return aggParent[id]; }, container: function (id) { return container[id]; },
      byClass: byClass, classNames: function () { return Object.keys(W).filter(function (k) { return /^IFC[A-Z0-9]+$/.test(k) && typeof W[k] === 'number'; }); } };
  }

  // ── facets: (model, element) -> true | false | null (null = not checked for this element) ──────
  function entityName(f, M, id) {
    var c = M.cls(id), ok = nameEq(f.name, c);
    if (!ok && M.schema === 'IFC2X3') { var t = M.typeOf(id); if (t != null) { var tc = M.cls(t).replace(/TYPE$/, '').replace(/STYLE$/, ''); ok = nameEq(f.name, tc); } }
    if (ok && f.predefinedType) {
      var pv = f.predefinedType;
      if (pv.simple === 'USERDEFINED') { var L = M.line(id), p = L.PredefinedType ? M.val(L.PredefinedType) : null; ok = !!(p && p.v === 'USERDEFINED') || (p == null && !!L.ObjectType); }
      else { var pt = M.predefinedType(id); ok = pt != null && valueEq(pv, { v: pt, t: 'str' }) === true; }
    }
    return ok;
  }
  function withCard(f, isPass) { if (isPass === null) return null; return f.cardinality === 'prohibited' ? !isPass : isPass; }
  function attribute(f, M, id) {
    if (!f.name || !f.name.simple) return null;   // a restriction on the attribute NAME: not checked here
    var L = M.line(id), has = Object.prototype.hasOwnProperty.call(L, f.name.simple) && f.name.simple !== 'expressID' && f.name.simple !== 'type';
    if (!has) return f.cardinality === 'optional' ? true : withCard(f, false);
    var raw = L[f.name.simple];
    var empty = raw == null || (raw.value === '' ) || (Array.isArray(raw) && !raw.length);
    var x = Array.isArray(raw) ? null : M.val(raw);
    if (!empty && x && x.logical) empty = true;
    if (empty) return withCard(f, false);
    if (f.value) {
      if (Array.isArray(raw) || !x || x.ref != null) return withCard(f, false);
      var r = valueEq(f.value, x); if (r === null) return null; return withCard(f, r);
    }
    return withCard(f, true);
  }
  function property(f, M, id) {
    if (!f.propertySet || !f.baseName) return null;
    var all = M.psets(id), sets = Object.keys(all).filter(function (k) { return nameEq(f.propertySet, k); });
    if (!sets.length) return f.cardinality === 'optional' ? true : withCard(f, false);
    for (var i = 0; i < sets.length; i++) {
      var P = all[sets[i]], names = Object.keys(P).filter(function (k) { if (!nameEq(f.baseName, k)) return false; var p = P[k]; if (p.unsupported) return true; if (p.list) return true; return p.x != null && !(p.x.t === 'str' && p.x.v === '') && !(p.x.logical); });
      if (!names.length) return f.cardinality === 'optional' ? true : withCard(f, false);
      for (var j = 0; j < names.length; j++) {
        var p = P[names[j]];
        if (p.unsupported) return null;
        if (p.list && !p.list.length) return withCard(f, false);
        if (f.dataType && p.dataType && p.dataType.toLowerCase() !== f.dataType.toLowerCase()) return withCard(f, false);
        if (f.dataType && p.quantity) return null;   // a quantity's data type is read from the schema in ifctester: not checked here
        if (f.value) {
          if ((p.x && p.x.t !== 'str' && p.x.t !== 'bool' && (p.unit || p.quantity)) || (p.x && p.x.t === 'float' && !p.dataType)) return null;   // a unit conversion ifctester applies: not checked here
          if (p.x && p.x.t === 'float' && /MEASURE$/.test(String(p.dataType)) && !/^IFC(POSITIVE)?RATIOMEASURE$|^IFCNORMALISEDRATIOMEASURE$|^IFCCOUNTMEASURE$|^IFCNUMERICMEASURE$/.test(String(p.dataType))) return null;
          var ok;
          if (p.list) ok = f.value.simple != null ? p.list.length && (function () { var c = castTo(f.value.simple, p.list[0]); return p.list.some(function (v) { return v.v === c; }); })() : p.list.some(function (v) { return valueEq(f.value, v) === true; });
          else { ok = valueEq(f.value, p.x); if (ok === null) return null; }
          if (!ok) return withCard(f, false);
        }
      }
    }
    return withCard(f, true);
  }
  function classification(f, M, id) {
    var leaf = M.classRefs(id), all = leaf.slice();
    leaf.forEach(function (r) { M.inheritedRefs(r).forEach(function (x) { if (all.indexOf(x) < 0) all.push(x); }); });
    if (!all.length) return f.cardinality === 'optional' ? true : withCard(f, false);
    if (f.value) {
      var vals = all.map(function (r) { var L = M.line(r), v = L.Identification || L.ItemReference; return v ? v.value : null; });
      var ok = vals.some(function (v) { return v != null && valueEq(f.value, { v: v, t: 'str' }) === true; });
      if (!ok) return withCard(f, false);
    }
    var systems = all.map(M.systemOf).filter(function (s) { return s != null; }).map(function (s) { var n = M.line(s).Name; return n ? n.value : null; });
    var ok2 = systems.some(function (s) { return s != null && f.system && valueEq(f.system, { v: s, t: 'str' }) === true; });
    return withCard(f, ok2);
  }
  function material(f, M, id) {
    var m = M.material(id);
    if (m == null) return f.cardinality === 'optional' ? true : withCard(f, false);
    if (!f.value) return withCard(f, true);
    var names = M.materialNames(m); if (!names) return null;
    return withCard(f, names.some(function (n) { return n != null && valueEq(f.value, { v: n, t: 'str' }) === true; }));
  }
  function partOf(f, M, id) {
    var walk;
    if (f.relation === 'IFCRELAGGREGATES') walk = M.aggParent;
    else if (f.relation === 'IFCRELCONTAINEDINSPATIALSTRUCTURE') {
      var c = M.container(id); if (c == null) return withCard(f, false);
      if (f.name && !nameEq(f.name, M.cls(c))) return withCard(f, false);
      if (f.predefinedType) { var pt = M.predefinedType(c); if (!(pt != null && valueEq(f.predefinedType, { v: pt, t: 'str' }) === true)) return withCard(f, false); }
      return withCard(f, true);
    } else return null;   // no relation (any parent) / IFCRELASSIGNSTOGROUP / IFCRELNESTS / voids-fills: not checked here
    var a = walk(id); if (a == null) return withCard(f, false);
    if (!f.name) return withCard(f, true);
    var n = 0;
    while (a != null && n++ < 100) {
      if (nameEq(f.name, M.cls(a))) {
        if (!f.predefinedType) return withCard(f, true);
        var p = M.predefinedType(a); return withCard(f, p != null && valueEq(f.predefinedType, { v: p, t: 'str' }) === true);
      }
      a = walk(a);
    }
    return withCard(f, false);
  }
  var FACETS = { entity: function (f, M, id) { return entityName(f, M, id); }, attribute: attribute, property: property, classification: classification, material: material, partOf: partOf };
  function describe(f) {
    var v = function (x) { return !x ? '' : x.simple != null ? x.simple : JSON.stringify(x.restriction.options); };
    if (f.kind === 'entity') return 'entity ' + v(f.name) + (f.predefinedType ? '.' + v(f.predefinedType) : '');
    if (f.kind === 'attribute') return 'attribute ' + v(f.name) + (f.value ? ' = ' + v(f.value) : '') + ' (' + f.cardinality + ')';
    if (f.kind === 'property') return 'property ' + v(f.propertySet) + '.' + v(f.baseName) + (f.dataType ? ' [' + f.dataType + ']' : '') + (f.value ? ' = ' + v(f.value) : '') + ' (' + f.cardinality + ')';
    if (f.kind === 'classification') return 'classification ' + v(f.system) + (f.value ? ' ' + v(f.value) : '') + ' (' + f.cardinality + ')';
    if (f.kind === 'material') return 'material' + (f.value ? ' ' + v(f.value) : '') + ' (' + f.cardinality + ')';
    if (f.kind === 'partOf') return 'partOf ' + (f.relation || 'any') + ' ' + v(f.name) + ' (' + f.cardinality + ')';
    return f.kind;
  }

  // ── check (ifctester Specification.validate) ───────────────────────────────────────────────────
  function check(ids, M) {
    var counts = { specs: 0, applicable: 0, reqs: 0, pass: 0, fail: 0, notChecked: 0 };
    var specs = ids.specs.map(function (s) {
      counts.specs++;
      var usage = s.minOccurs !== 0 ? 'required' : (s.maxOccurs === 0 ? 'prohibited' : 'optional');
      var ent = s.applicability.filter(function (f) { return f.kind === 'entity'; })[0];
      var reqs = s.requirements.map(function (f, i) { return { idx: i, facet: f.kind, text: describe(f), verdict: 'pass', failed: [], notChecked: [], why: null }; });
      var out = { name: s.name, ifcVersion: s.ifcVersion, usage: usage, applicable: [], status: 'pass', requirements: reqs };
      if (!ent || !ent.name || !ent.name.simple && !(ent.name.restriction && ent.name.restriction.options.enumeration)) {
        reqs.forEach(function (r) { r.verdict = 'not checked'; r.why = 'the applicability has no entity facet with a name or a name enumeration (whole-file populations are not checked here)'; });
        out.status = 'incomplete'; counts.reqs += reqs.length; counts.notChecked += reqs.length; return out;
      }
      var names = ent.name.simple ? [ent.name.simple] : ent.name.restriction.options.enumeration.slice();
      var pop = []; names.forEach(function (n) { M.byClass(String(n).toUpperCase()).forEach(function (id) { if (pop.indexOf(id) < 0) pop.push(id); }); });
      pop = pop.filter(function (id) { return entityName(ent, M, id); });
      var unknownAp = null;
      var applicable = pop.filter(function (id) {
        for (var i = 0; i < s.applicability.length; i++) {
          var f = s.applicability[i]; if (f === ent) continue;
          var fn = FACETS[f.kind], r = fn ? fn(f, M, id) : null;
          if (r === null) { unknownAp = describe(f); return false; }
          if (!r) return false;
        }
        return true;
      });
      if (unknownAp) { reqs.forEach(function (r) { r.verdict = 'not checked'; r.why = 'an applicability facet is not checked here: ' + unknownAp; }); out.status = 'incomplete'; counts.reqs += reqs.length; counts.notChecked += reqs.length; return out; }
      out.applicable = applicable.map(M.guid); counts.applicable += applicable.length;
      if (s.maxOccurs !== 0) applicable.forEach(function (id) {
        s.requirements.forEach(function (f, i) {
          var fn = FACETS[f.kind], r = fn ? (f.kind === 'entity' ? entityName(f, M, id) : fn(f, M, id)) : null;
          if (r === null) reqs[i].notChecked.push(M.guid(id)); else if (!r) reqs[i].failed.push(M.guid(id));
        });
      });
      reqs.forEach(function (r) {
        r.verdict = r.failed.length ? 'fail' : r.notChecked.length ? 'not checked' : 'pass';
        if (s.minOccurs !== 0 && !applicable.length) r.verdict = 'fail';   // a required specification that applies to nothing fails (ifctester: every requirement status False)
      });
      if (reqs.some(function (r) { return r.verdict === 'fail'; })) out.status = 'fail';
      else if (reqs.some(function (r) { return r.verdict === 'not checked'; })) out.status = 'incomplete';
      if (s.minOccurs !== 0 && !applicable.length) out.status = 'fail';
      if (s.maxOccurs === 0 && applicable.length) out.status = 'fail';
      reqs.forEach(function (r) { counts.reqs++; if (r.verdict === 'pass') counts.pass++; else if (r.verdict === 'fail') counts.fail++; else counts.notChecked++; });
      return out;
    });
    return { specs: specs, counts: counts };
  }

  return { parse: parse, check: check, modelOf: modelOf, describe: describe, _valueEq: valueEq };
});
