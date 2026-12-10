// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — whats_here.js: WHAT'S HERE at a scanned spot (prompts/NLP_GUIDED_CATEGORIES.md "Item 4a" = spec (c); owner 2026-12-09: "At a spot QRed, the NL says, there is a clash here and zooms to it
//   giving the details, and offer to share it"). Witness: viewer/tests/witness_whats_here.js (W-WHATS-HERE) + viewer/tests/probe_whats_here.js (P-WHATS-HERE). READ THEIR LOGS after every run.
// A.whatsHere(point, lead) — point = { x, y, z } IFC metres (the anchored element's centre); lead = the lines the anchor already says ("You are at Door 2.").
//   Gathers: the OPEN clash run's clashes (A._currentClashes, each at A._clashPoint — the one owner of a clash's point) · this building's Issue Log entries (IndexedDB, at their element's centre) · the snags
//   (issue_snags, their IFC point). Keeps the ones AT the point by the ONE rule HudCue.nearHere (hud_cue's arrival distances). Talk says it as ONE turn (find_talk.js F.here, A._hereTalk): nothing near -> the lead alone.
//   hud_cue.js comes in this row's src as a FILE (its pure HudCue api), never its setup: the HUD arrow stays off unless ?hud=1 asked for it.
//   No clash run open -> no clash is looked for (never a run started by a scan). READ THE LOG: §WHATS_HERE clashes= issues= near_clashes=[id:d…] said=
(function (root) {
  'use strict';
  function setupWhatsHere(A) {
    var _issueCache = null;   // the Issue Log is read once per page (an issue saved later is a new photo of the same walk; re-read on the next page)
    function _num(v) { return typeof v === 'number' && isFinite(v); }
    function centreOf(guid) {
      try { var r = A.dbQuery('SELECT center_x, center_y, center_z FROM element_transforms WHERE guid = ?', [guid]); if (r && r.length && _num(r[0][0]) && _num(r[0][1])) return { x: r[0][0], y: r[0][1], z: _num(r[0][2]) ? r[0][2] : 0 }; } catch (e) { /* no row */ }
      return null;
    }
    async function issueItems() {
      var out = [];
      try { (A.dbQuery('SELECT id, ifc_x, ifc_y, ifc_z FROM issue_snags') || []).forEach(function (r) { if (_num(r[1]) && _num(r[2])) out.push({ id: 'snag:' + r[0], x: r[1], y: r[2], z: _num(r[3]) ? r[3] : 0, kind: 'issue' }); }); } catch (e) { /* no snag table */ }
      if (_issueCache === null) { _issueCache = []; try { if (typeof A._getAllIssues === 'function') _issueCache = (await A._getAllIssues()) || []; } catch (e) { _issueCache = []; } }
      _issueCache.forEach(function (it) { if (!it || !it.element_guid || (it.building && A.activeBuilding && it.building !== A.activeBuilding)) return; var c = centreOf(it.element_guid); if (c) out.push({ id: 'issue:' + it.id, x: c.x, y: c.y, z: c.z, kind: 'issue' }); });
      return out;
    }
    function clashItems() {
      var C = A._currentClashes || [], out = [];
      if (!C.length || typeof A._clashPoint !== 'function') return out;
      C.forEach(function (c, i) { var p = A._clashPoint(c); if (p && _num(p.x) && _num(p.y)) out.push({ id: i, x: p.x, y: p.y, z: _num(p.z) ? p.z : 0, kind: 'clash', a: c[2], b: c[3] }); });
      return out;
    }
    A.whatsHere = async function (point, lead) {
      lead = (lead || []).filter(Boolean);
      if (!point || !_num(point.x) || !_num(point.y)) { console.log('§WHATS_HERE none (no point)'); if (lead.length && A.talkSay) A.talkSay(lead.join(' ')); return null; }
      if (!window.HudCue || !window.HudCue.nearHere) { console.log('§WHATS_HERE none (hud_cue not loaded)'); if (lead.length && A.talkSay) A.talkSay(lead.join(' ')); return null; }
      var cl = window.HudCue.nearHere(point, clashItems()), is = window.HudCue.nearHere(point, await issueItems());
      var h = { lead: lead, clashes: cl.map(function (o) { return { id: o.item.id, d: +o.d.toFixed(2), text: null }; }), issues: is.length };
      var t = typeof A._hereTalk === 'function' ? A._hereTalk(h) : null;
      if (!t && lead.length && A.talkSay) A.talkSay(lead.join(' '));   // Talk not mounted: the anchor's own lines still go out
      console.log('§WHATS_HERE clashes=' + h.clashes.length + ' issues=' + h.issues + ' near_clashes=' + JSON.stringify(h.clashes.map(function (c) { return c.id + ':' + c.d; })) + ' at=' + [point.x, point.y, point.z].map(function (v) { return (+v || 0).toFixed(2); }).join(',') + ' said=' + JSON.stringify(t ? t.text : lead.join(' ')));
      return h;
    };
    console.log('§WHATS_HERE ready');
  }
  if (root) root.setupWhatsHere = setupWhatsHere;
})(typeof window !== 'undefined' ? window : null);
