// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — whats_here.js: WHAT'S HERE at a scanned spot (prompts/NLP_GUIDED_CATEGORIES.md "Item 4a" = spec (c); owner 2026-12-09: "At a spot QRed, the NL says, there is a clash here and zooms to it
//   giving the details, and offer to share it"). Witness: viewer/tests/witness_whats_here.js (W-WHATS-HERE) + viewer/tests/probe_whats_here.js (P-WHATS-HERE). READ THEIR LOGS after every run.
// A.whatsHere(point, lead) — point = { x, y, z } IFC metres (the anchored element's centre); lead = the lines the anchor already says ("You are at Door 2.").
//   Gathers: the OPEN clash run's clashes (A._currentClashes, each at A._clashPoint — the one owner of a clash's point) · this building's Issue Log entries (IndexedDB, at their element's centre) · the snags
//   (issue_snags, their IFC point). Keeps the ones AT the point by the ONE rule HudCue.nearHere (hud_cue's arrival distances). Talk says it as ONE turn (find_talk.js F.here, A._hereTalk): nothing near -> the lead alone.
//   hud_cue.js comes in this row's src as a FILE (its pure HudCue api), never its setup: the HUD arrow stays off unless ?hud=1 asked for it.
//   No clash run open -> no clash is looked for (never a run started by a scan). READ THE LOG: §WHATS_HERE clashes= issues= near_clashes=[id:d…] offers= said=
//   Item 4b (spec (e)): the FOLLOW-UP offers built here from the data (here_offers.js, pure): per clash "how they are connected" (the two elements' own fields), the issues one at a time, a bin's contents
//   (an integer id = an M_Locator_ID, read from this page's ONE ERP copy, ProjOrderState.shared). A "yes" to "Is that the one?" -> A._hereDoc: the card + the glasses get the number ONLY. §HERE_OFFER / §HERE_DOC / §HUD_DEVICE doc=
(function (root) {
  'use strict';
  function setupWhatsHere(A) {
    var _issueCache = null;   // the Issue Log is read once per page (an issue saved later is a new photo of the same walk; re-read on the next page)
    function _num(v) { return typeof v === 'number' && isFinite(v); }
    function centreOf(guid) {
      try { var r = A.dbQuery('SELECT center_x, center_y, center_z FROM element_transforms WHERE guid = ?', [guid]); if (r && r.length && _num(r[0][0]) && _num(r[0][1])) return { x: r[0][0], y: r[0][1], z: _num(r[0][2]) ? r[0][2] : 0 }; } catch (e) { /* no row */ }
      return null;
    }
    function msg(k, repl, d) { return typeof window._trl === 'function' ? window._trl(k, repl, d) : null; }
    // Item 4b: an element's own fields for "how they are connected" (elements_meta + its room via rel_contained_in_space); nothing invented, a missing value stays missing
    function fieldsOf(guid, cls, disc, name) {
      var e = { cls: cls, disc: disc, name: name, storey: null, mat: null, room: null };
      try { var r = A.dbQuery('SELECT ifc_class, element_name, storey, discipline, material_name FROM elements_meta WHERE guid = ?', [guid]); if (r && r.length) { e.cls = r[0][0] || e.cls; e.name = r[0][1] || e.name; e.storey = r[0][2]; e.disc = r[0][3] || e.disc; e.mat = r[0][4]; } } catch (x) { /* no meta */ }
      try { var s = A.dbQuery('SELECT s.name FROM rel_contained_in_space c JOIN spatial_structure s ON s.guid = c.space_guid WHERE c.element_guid = ? LIMIT 1', [guid]); if (s && s.length) e.room = s[0][0]; } catch (x) { /* no room relation */ }
      return e;
    }
    // Item 4b: the bin's offers — only for an integer id (an M_Locator_ID; an IFC GUID never opens the store) that the store holds as a locator. The store = this page's ONE ERP copy (ProjOrderState.shared).
    async function binOffers(id) {
      if (!/^\d+$/.test(String(id || ''))) return [];
      var PS = window.ProjOrderState, SQL = A._SQL || window.SQL || window._SQL_CACHED, HO = window.HereOffers;
      if (!PS || !PS.shared || !SQL || !HO) { console.log('§HERE_OFFER bin none (no store on this page)'); return []; }
      var st = await PS.shared(SQL, function () { return A.cachedFetch('../erp/ad_seed.db'); }, 'whats_here');
      var q = function (sql, p) { var r = st.db.exec(sql, p || []); if (!r.length) return []; var c = r[0].columns; return r[0].values.map(function (v) { var o = {}; c.forEach(function (n, i) { o[n.toLowerCase()] = v[i]; }); return o; }); };
      var offs = HO.binOffers(q, +id, msg); console.log('§HERE_OFFER bin=' + id + ' offers=' + offs.length + ' src=' + st.src); return offs;
    }
    // Item 4b: a "yes" to "Is that the one?" — the phone shows the record (ONE card, reused), the glasses get the document number ONLY (HereOffers.glassesOf)
    A._hereDoc = function (d) {
      if (!d) return; var c = document.getElementById('here-doc');
      if (!c) { c = document.createElement('div'); c.id = 'here-doc'; c.style.cssText = 'position:fixed;left:8px;right:8px;bottom:64px;z-index:40;background:rgba(20,24,32,.94);color:#fff;border-radius:10px;padding:8px 36px 8px 12px;font:14px/1.35 system-ui,sans-serif';
        var t = document.createElement('div'); t.className = 'here-doc-t'; t.style.fontWeight = '600'; var l = document.createElement('div'); l.className = 'here-doc-l';
        var x = document.createElement('button'); x.textContent = '×'; x.setAttribute('data-trl-title', 'ui_close'); x.title = (msg('ui_close', null, 'Close')); x.style.cssText = 'position:absolute;right:6px;top:4px;background:none;border:0;color:#fff;font-size:20px'; x.onclick = function () { c.style.display = 'none'; };
        c.appendChild(t); c.appendChild(l); c.appendChild(x); document.body.appendChild(c); }
      c.querySelector('.here-doc-t').textContent = d.label; c.querySelector('.here-doc-l').textContent = (d.lines || []).join(' '); c.style.display = 'block';
      console.log('§HERE_DOC shown=' + JSON.stringify(d.label));
      var dv = A.hudDevice; if (dv && A.hudDeviceLive && typeof dv.push === 'function' && window.HereOffers) { var g = window.HereOffers.glassesOf(d); try { dv.push(g); console.log('§HUD_DEVICE doc=' + JSON.stringify(g)); } catch (e) { console.log('§HUD_DEVICE push_err ' + (e && e.message)); } }
    };
    async function issueItems() {
      var out = [];
      try { (A.dbQuery('SELECT id, ifc_x, ifc_y, ifc_z, label FROM issue_snags') || []).forEach(function (r) { if (_num(r[1]) && _num(r[2])) out.push({ id: 'snag:' + r[0], x: r[1], y: r[2], z: _num(r[3]) ? r[3] : 0, kind: 'issue', notes: r[4] }); }); } catch (e) { /* no snag table */ }
      if (_issueCache === null) { _issueCache = []; try { if (typeof A._getAllIssues === 'function') _issueCache = (await A._getAllIssues()) || []; } catch (e) { _issueCache = []; } }
      _issueCache.forEach(function (it) { if (!it || !it.element_guid || (it.building && A.activeBuilding && it.building !== A.activeBuilding)) return; var c = centreOf(it.element_guid); if (c) out.push({ id: 'issue:' + it.id, x: c.x, y: c.y, z: c.z, kind: 'issue', notes: it.notes, name: it.element_name }); });
      return out;
    }
    function clashItems() {
      var C = A._currentClashes || [], out = [];
      if (!C.length || typeof A._clashPoint !== 'function') return out;
      C.forEach(function (c, i) { var p = A._clashPoint(c); if (p && _num(p.x) && _num(p.y)) out.push({ id: i, x: p.x, y: p.y, z: _num(p.z) ? p.z : 0, kind: 'clash', a: c[2], b: c[3], row: c }); });
      return out;
    }
    A.whatsHere = async function (point, lead) {
      lead = (lead || []).filter(Boolean);
      if (!point || !_num(point.x) || !_num(point.y)) { console.log('§WHATS_HERE none (no point)'); if (lead.length && A.talkSay) A.talkSay(lead.join(' ')); return null; }
      if (!window.HudCue || !window.HudCue.nearHere) { console.log('§WHATS_HERE none (hud_cue not loaded)'); if (lead.length && A.talkSay) A.talkSay(lead.join(' ')); return null; }
      var cl = window.HudCue.nearHere(point, clashItems()), is = window.HudCue.nearHere(point, await issueItems());
      var HO = window.HereOffers, R = function (o) { var c = o.item.row || []; return HO ? HO.connectOffer(fieldsOf(c[0], c[2], c[4], c[6]), fieldsOf(c[1], c[3], c[5], c[7]), msg) : null; };   // Item 4b
      var offers = HO ? HO.issueOffers(is.map(function (o) { return { notes: o.item.notes, name: o.item.name }; }), msg).concat(await binOffers(point.id)) : [];
      var h = { lead: lead, clashes: cl.map(function (o) { return { id: o.item.id, d: +o.d.toFixed(2), text: null, connect: R(o) }; }), issues: is.length, offers: offers };
      var t = typeof A._hereTalk === 'function' ? A._hereTalk(h) : null;
      if (!t && lead.length && A.talkSay) A.talkSay(lead.join(' '));   // Talk not mounted: the anchor's own lines still go out
      console.log('§WHATS_HERE clashes=' + h.clashes.length + ' issues=' + h.issues + ' near_clashes=' + JSON.stringify(h.clashes.map(function (c) { return c.id + ':' + c.d; })) + ' at=' + [point.x, point.y, point.z].map(function (v) { return (+v || 0).toFixed(2); }).join(',') + ' offers=' + offers.length + ' said=' + JSON.stringify(t ? t.text : lead.join(' ')));
      return h;
    };
    console.log('§WHATS_HERE ready');
  }
  if (root) root.setupWhatsHere = setupWhatsHere;
})(typeof window !== 'undefined' ? window : null);
