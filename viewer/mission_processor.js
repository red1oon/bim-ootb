// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md WO-25 "The desktop processor: a Project Order's new Requests become a mission file" + REVIEW LOG "SHAPE REVIEW" / "OWNER'S MODEL NOTES".
//   Witness: viewer/tests/witness_mission_processor.js (W-MISSION-PREPARE). READ THE LOG after every run: §MISSION_PREPARE  §MISSION_PREPARE_TASK  §MISSION_PREPARE_SKIP  §REQ_CHANGED.
// ISSUE: HQ computes, the phone receives. On the DESKTOP one action takes the Requests of a Project Order that are still New (Request Type "Site Task"), works out for each which element(s) it is for,
//        where they are, in what order to visit them and by which walking path, writes ONE mission file in the WO-24 format (viewer/task_mission.js loads it) and moves exactly those Requests to
//        Prepared. Desktop only: this file is flagged "phone": false (phoneGroup hq) and is loaded on demand by the `missionproc` row of APP.lazy; nothing of it is requested at boot.
// APP.prepareMission(projectId, opts) -> { mission, prepared:[R_Request_ID], skipped:[{request, why}], counts, error? }   opts = { start:{x,y,storey}?, radius_m? }
//   a. the Requests of C_Project projectId whose Status is the DEFAULT OPEN status of the "Site Task" Status Category (New) and whose Request Type is on that category,
//      ordered by DateStartPlan (empty last), then DocumentNo (legacy's order of a series).
//   b. elements: R_Request.M_Product_ID -> M_Product.Value. A GUID that is in the open model's elements_meta = that ONE element. Otherwise Value is an IFC class = every element of that class in the
//      model, narrowed to the project's pushed set (C_Project.Note) when one is stored — read through FindErpPush.linkBackSet, the one reader rule. A Request that resolves to no positioned element is NOT
//      prepared: it stays New and is listed in `skipped` with its reason.
//   c. one task per element { id, documentno, type, summary, guid, storey, x, y, seq, path, path_kind }: id = R_Request_UU, or R_Request_UU#guid when the Request has several elements; x,y = element_transforms
//      centre (IFC plane — the frame viewer/task_arrival.js and walk.js _walkTaskArrive use), storey = elements_meta.storey.
//   d. order inside a Request: nearest-next from the previous task's spot (ties: smallest guid); across Requests: the order of (a). DISTANCE = sqrt(dx^2 + dy^2 + dz^2) with dz = the difference of the two
//      storeys' floor heights (A.walkStoreyLevels) — a floor apart costs its height, so the walk does not zigzag between floors. With no previous spot (no opts.start) the first task of the mission is the
//      Request's smallest guid.
//   e. path of each task = the room graph's route from the previous task's room to this task's room (RoomGraph.shortestPath, its `polyline` as [x,y,"storey"]), with the previous spot in front and the element
//      at the end. The element's room = viewer/location_axis.js (LocationAxis.derive locOf), kept only when that room is a node of the room graph. The FIRST task starts at opts.start (its room = the graph
//      room whose rectangles hold the point on that storey); without it the first task gets the two-point line room-centre -> element and the result says start=none. Where there is no route (no rooms
//      compiled, the element or the start is in no room, no door route) the path is the two-point straight line and the task says path_kind:"straight" — counted in the log, never silent.
//      A route inside ONE room (both spots in the same room) is routed with 0 hops: [previous spot, element].
//   f. types: per Request Type { name, radius_m, form:null, resolutions }. radius_m = opts.radius_m (WO-34: the office's "Arrival distance (m)"), the same number for every type, so the task card opens by walking within that
//      plan distance of the element (viewer/task_arrival.js); EMPTY (undefined/null/'') = null = no distance anywhere, the card opens by "I'm here" / the code only. Anything else must be a finite number > 0, else the run is
//      REFUSED before it reads or moves anything (A.missionRadius). The file stays version 1. A richer form is a later order.
//   WO-31 — the standard task form's lists, every one an existing legacy row, no new column and no new fixed row:
//      resolutions = every ACTIVE R_Resolution row of the project's client (client 0 too), ordered by name, the same list under every type (legacy's Request screen offers that one list for every type: the column has no
//        validation rule and R_RequestType has no link to R_Resolution). Empty when the store has none: the form then offers Done / Can't proceed only.
//      checklist = PER TASK (a Request, so every task of it): the lines of the Standard Response picked on the Request (R_Request.R_StandardResponse_ID -> R_StandardResponse.ResponseText, one line per non-empty text
//        line); else, while the Request is still New, the lines of its Result (legacy pastes the response's text into Result when it is picked: CalloutRequest.copyResponse :88-103, and clears the id on the first
//        change: RequestEventHandler.java :213); else none (the task has no `checklist` key and the phone shows the plain form). §MISSION_CHECKLIST request= source=<response|result|none> lines=.
//      materials (mission.materials) = the distinct products of the lines of the project (C_ProjectLine.M_Product_ID -> M_Product name + C_UOM symbol), ordered by name; [] when the project has no lines.
// A Request that carries a Result moves status like any other: legacy writes the R_RequestUpdate row from it and clears it (erp/request_changed.js, RequestEventHandler.java :192-215) — the checklist is already in the file.
// STATUS MOVE (only for prepared Requests, only after the file validates through TaskMission.validate with refused=0): R_Status_ID -> the status after New (Next_Status_ID, else the next SeqNo of the
//      category), in ONE SAVEPOINT, each through RequestChanged.requestChanged (erp/request_changed.js): the History row (R_RequestAction, the previous status) as legacy writes it on a status change.
//      A file that does not validate moves NOTHING.
// WO-36 - REQUESTS HAVE ONE HOME: every r_request / r_requestaction / r_requestupdate / r_standardresponse / r_resolution / r_requesttype / r_status read below is the ERP's own view (base + signed tip, viewer/request_ledger.js tr()),
//        and every Request write is ONE signed op group through the ERP's ledger funnel (erp/ledger_core.js), recorded under the ERP user signed in on this device; no login = refused, nothing written.
//        The Project-Order tables (c_project, c_projectline, m_product ...) are still read from the viewer's store (the existing overlay).
// THE STORE: the Kernel ERP database is the page's shared Project-Order store (ProjOrderState.shared — the same instance the › ERP push writes), persisted to OPFS after the move.
(function (root) {
  'use strict';
  var CAT_UU = 'bdf15a57-436f-44d1-89f6-3925563cf296';    // R_StatusCategory "Site Task"   (erp/ad_site_task_overlay.js, same UU on the legacy pilot)
  var TYPE_UU = 'be7c0c0c-4b1e-4fbb-ac29-3ad08c1d13a9';   // R_RequestType "Site Task"
  var VPFX = 'BIM model version ';                         // viewer/proj_fold.js: C_Project.Description = VPFX + the model version tag

  function log(s) { console.log(s); }
  function num(v) { return typeof v === 'number' && isFinite(v); }

  function setupMissionProcessor(A) {
    if (A.prepareMission) return;

    function rows(db, sql, p) { var r = db.exec(sql, p || []); if (!r.length) return []; var c = r[0].columns; return r[0].values.map(function (v) { var o = {}; c.forEach(function (n, i) { o[n.toLowerCase()] = v[i]; }); return o; }); }
    function kernelDb() {
      var SQL = A._SQL || window.SQL || window._SQL_CACHED, PS = window.ProjOrderState;
      if (!SQL || !PS || !PS.shared) return Promise.reject(new Error('the ERP store is not available on this page'));
      return PS.shared(SQL, function () { return A.cachedFetch('../erp/ad_seed.db'); }, 'mission_processor').then(function (st) { return st.db; });
    }

    // WO-36: the ledger (request_ledger.js): tr() reads a Request table as the ERP shows it (base + signed tip); only valid after `await ledger()`
    var _RL = null;
    async function ledger() { if (!_RL) { if (!A.requestLedger) await A.lazy('missionproc'); _RL = await A.requestLedger(); } return _RL; }
    function tr(sql, p) { return _RL.rows(sql, p || []); }
    // one Request change as signed ops (the rules of erp/request_changed.js) - {ok, ops} | {ok:false, error}
    function opsFor(id, changes, o) { var d = _RL.ops(id, changes, o); return d; }

    // the Site Task rows: the ERP's boot overlay (erp/ad_site_task_overlay.js, the ONE owner of the rows, outside the Team base hash) is ensured on this store; a no-op when the rows are there
    async function siteTask(db) {
      await ledger();
      var O = window.AdSiteTaskOverlay; if (!O || !O.ensure) throw new Error('erp/ad_site_task_overlay.js is not loaded');
      var r0 = O.ensure(db), how = r0.added ? 'ensured ' + r0.added + ' rows' : 'present', cat = tr('SELECT r_statuscategory_id AS id FROM r_statuscategory WHERE r_statuscategory_uu=?', [CAT_UU])[0];
      if (!cat) throw new Error('no Site Task status category');
      var sts = tr("SELECT * FROM r_status WHERE r_statuscategory_id=? AND isactive='Y' ORDER BY seqno", [cat.id]);
      var nw = sts.filter(function (s) { return s.isdefault === 'Y' && s.isopen === 'Y'; })[0];   // MStatus.getDefault: the default status of the category, ORDER BY SeqNo
      if (!nw) throw new Error('the Site Task category has no default open status');
      // legacy keeps Next_Status_ID only with a timeout (MStatus.java:278): when it is cleared, the next SeqNo is the order of the category
      function after(st) {
        var n = null;
        if (st.next_status_id != null) n = sts.filter(function (s) { return Number(s.r_status_id) === Number(st.next_status_id); })[0] || null;
        return n || sts.filter(function (s) { return Number(s.seqno) > Number(st.seqno) && s.isopen === 'Y'; })[0] || null;
      }
      var next = after(nw);
      if (!next) throw new Error('the Site Task category has no status after ' + nw.name);
      var onsite = after(next);   // WO-26: the status a pickup moves a Prepared Request to
      function afterAny(st) { var n = null; if (st.next_status_id != null) n = sts.filter(function (s) { return Number(s.r_status_id) === Number(st.next_status_id); })[0] || null; return n || sts.filter(function (s) { return Number(s.seqno) > Number(st.seqno); })[0] || null; }
      var reported = onsite ? after(onsite) : null, verified = reported ? afterAny(reported) : null;   // WO-15: Reported (open), Verified (closed, final close)
      log('§MISSION_PREPARE_ROWS category=' + cat.id + ' rows=' + how + ' new=' + nw.r_status_id + '(' + nw.name + ') prepared=' + next.r_status_id + '(' + next.name + ') onsite=' + (onsite ? onsite.r_status_id + '(' + onsite.name + ')' : 'none') + ' statuses=' + sts.map(function (s) { return s.name; }).join('>'));
      return { cat: cat.id, nw: nw, next: next, onsite: onsite, reported: reported, verified: verified, sts: sts };
    }

    A._siteTaskRows = siteTask;   // WO-50: the open-trigger of a clash link (viewer/clash_open_request.js) reads the Site Task rows through this ONE owner, never a second copy of the UUs

    // the open model's elements
    var ELSQL = 'SELECT m.guid, m.ifc_class, m.element_name, m.storey, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z FROM elements_meta m LEFT JOIN element_transforms t ON t.guid = m.guid ';
    function elObj(r) { return { guid: r[0], cls: r[1], name: r[2], storey: r[3], x: r[4], y: r[5], z: r[6], bx: r[7], by: r[8], bz: r[9] }; }
    function positioned(e) { return e.storey != null && String(e.storey) !== '' && num(e.x) && num(e.y); }
    function elementsOf(value, pushed) {
      var one = A.dbQuery(ELSQL + 'WHERE m.guid = ?', [value]).map(elObj);
      if (one.length) return { kind: 'guid', all: one, els: one.filter(positioned), narrowed: false };
      var all = A.dbQuery(ELSQL + 'WHERE m.ifc_class = ? ORDER BY m.guid', [value]).map(elObj);
      if (!all.length) return { kind: 'none', all: [], els: [], narrowed: false };
      var narrowed = !!(pushed && pushed.n), kept = narrowed ? all.filter(function (e) { return pushed.has[e.guid]; }) : all;
      return { kind: 'class', all: all, els: kept.filter(positioned), narrowed: narrowed, inClass: all.length, inSet: kept.length };
    }

    // WO-28: the pushed set of a project (C_Project.Note), read through FindErpPush.linkBackSet - the one reader rule - as { n, has:{guid:1} }
    function pushedOf(note) {
      var FEP = window.FindErpPush; if (!FEP || !FEP.linkBackSet) throw new Error('viewer/find_erp_push.js is not loaded');
      var set = FEP.linkBackSet(note), pushed = { n: set.length, has: {} }; set.forEach(function (g) { pushed.has[g] = 1; }); return pushed;
    }
    // WO-28: the ONE resolver of a Request to the elements it covers (erp/site_progress.js takes it as an argument and copies none of its rules): the Request's product Value -> elementsOf (a GUID = that one
    // element; a class = the class's elements inside the project's pushed set), the POSITIONED ones - the same elements prepareMission turns into tasks. Returns a function(request row) -> [guid]; a Request with no
    // product, or one whose Value is neither an element nor a class of the open model, covers none. Cached per class Value for the life of the resolver.
    A.requestResolver = function (db, proj) {
      var pushed = pushedOf(proj && proj.note), byValue = {};
      return function (req) {
        if (req.m_product_id == null) return [];
        var p = rows(db, 'SELECT value FROM m_product WHERE m_product_id=?', [req.m_product_id])[0];
        if (!p || p.value == null || p.value === '') return [];
        var v = String(p.value); if (!byValue[v]) byValue[v] = elementsOf(v, pushed).els.map(function (e) { return e.guid; });
        return byValue[v].slice();
      };
    };
    A._siteStore = kernelDb;   // the shared Kernel ERP store (ProjOrderState.shared), for the site-progress view

    // WO-34: the office's arrival distance. undefined / null / '' -> { ok, value:null } (no distance assumed anywhere); otherwise a finite number > 0 (a numeric string is read as that number) or { ok:false, why }.
    A.missionRadius = function (v) {
      if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) return { ok: true, value: null };
      var n = typeof v === 'number' ? v : (typeof v === 'string' && /^[+-]?(\d+\.?\d*|\.\d+)$/.test(v.trim()) ? Number(v.trim()) : NaN);
      if (!num(n) || !(n > 0)) return { ok: false, why: 'Arrival distance must be a number greater than 0 (metres), or empty.' };
      return { ok: true, value: n };
    };

    function levelZ(storey) { var lv = A.walkStoreyLevels || []; for (var i = 0; i < lv.length; i++) if (String(lv[i].storey) === String(storey)) return lv[i].floorZ; return 0; }
    function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y, dz = levelZ(a.storey) - levelZ(b.storey); return Math.sqrt(dx * dx + dy * dy + dz * dz); }

    // the rooms: a node of the room graph, or null. The graph is the Find panel's own (A.getRoomGraph); A.ensureRooms compiles rooms into the open model when it has none (the Find room tree does the same)
    async function roomsReady() {
      var out = { graph: null, RG: window.RoomGraph || null, note: '' };
      try {
        await A.loadNavigate();
        out.RG = window.RoomGraph || null;
        if (A.ensureRooms) { var er = await A.ensureRooms({}); out.note = 'ensureRooms=' + (er && er.status) + (er && er.rooms != null ? ' rooms=' + er.rooms : ''); }
        out.graph = A.getRoomGraph ? A.getRoomGraph() : null;
      } catch (e) { out.note = 'rooms unavailable: ' + (e && e.message); }
      if (!out.graph || !out.RG || !out.RG.shortestPath) { out.graph = null; if (!out.note) out.note = 'no room graph'; }
      return out;
    }
    function levelName(name, z) {   // a graph storey name, mapped onto a name of A.walkStoreyLevels (the validator's names)
      var lv = A.walkStoreyLevels || []; if (!lv.length) return name;
      for (var i = 0; i < lv.length; i++) if (String(lv[i].storey) === String(name)) return lv[i].storey;
      var best = null, bd = Infinity; for (var k = 0; k < lv.length; k++) { var d = Math.abs(lv[k].floorZ - z); if (d < bd) { bd = d; best = lv[k]; } }
      return best ? best.storey : name;
    }
    function roomAt(R, x, y, storey) {   // the graph room whose rectangles hold the point on that storey
      if (!R.graph) return null;
      var ns = R.graph.nodesByGuid, g;
      for (g in ns) {
        var n = ns[g]; if (n.kind !== 'room' || String(n.storey) !== String(storey)) continue;
        for (var i = 0; i < (n.rects || []).length; i++) { var r = n.rects[i]; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return n.guid; }
      }
      return null;
    }

    // ── the mission ──────────────────────────────────────────────────────────────────────────────────────────────────
    A.prepareMission = async function (projectId, opts) {
      opts = opts || {};
      var skipped = [], prepared = [], tasks = [], counts = { routed: 0, straight: 0, hops: 0 };   // tasks = every group's tasks together (for the counts); each mission file holds its own role's
      var fail = function (msg) { log('§MISSION_PREPARE project=' + projectId + ' ERROR ' + msg); return { mission: null, prepared: [], skipped: skipped, counts: counts, error: msg }; };
      var rad = A.missionRadius(opts.radius_m), radTxt = rad.ok && rad.value != null ? String(rad.value) : 'none';
      if (!rad.ok) { log('§MISSION_PREPARE_REFUSED project=' + projectId + ' radius_m=' + JSON.stringify(String(opts.radius_m)) + ' why=' + rad.why); return { mission: null, prepared: [], skipped: skipped, counts: counts, error: rad.why, refused_radius: true }; }
      if (!A.db || !A.dbQuery) return fail('no model is open');
      if (!window.TaskMission || !window.TaskMission.validate) await A.lazy('tasks');   // the mission file's own validator (viewer/task_mission.js) — one owner
      if (!(A.walkStoreyLevels && A.walkStoreyLevels.length) && typeof A.cacheStoreyLevels === 'function') A.cacheStoreyLevels();
      var db = await kernelDb(); await ledger();
      var G = await _RL.guard(); if (!G.ok) { log('§MISSION_PREPARE project=' + projectId + ' REFUSED ' + G.why); return { mission: null, prepared: [], skipped: skipped, counts: counts, error: G.why, refused_login: true }; }
      var ST = await siteTask(db);
      var proj = rows(db, 'SELECT * FROM c_project WHERE c_project_id=?', [projectId])[0];
      if (!proj) return fail('no Project Order ' + projectId);
      var reqs = tr('SELECT r.*, t.r_requesttype_uu AS type_uu, t.name AS type_name FROM r_request r JOIN r_requesttype t ON t.r_requesttype_id = r.r_requesttype_id ' +
        "WHERE r.c_project_id = ? AND r.isactive = 'Y' AND t.r_statuscategory_id = ? AND r.r_status_id = ? ORDER BY (r.datestartplan IS NULL), r.datestartplan, r.documentno", [projectId, ST.cat, ST.nw.r_status_id]);
      var R = await roomsReady();   // loads the Find stack too (FindErpPush, RoomGraph), so it comes before the pushed-set read
      var pushed = pushedOf(proj.note);
      log('§MISSION_PREPARE_SCOPE project=' + projectId + ' value=' + proj.value + ' new_requests=' + reqs.length + ' pushed_set=' + pushed.n + ' rooms=' + (R.graph ? 'graph(' + Object.keys(R.graph.nodesByGuid).length + ' nodes)' : 'none') + (R.note ? ' (' + R.note + ')' : ''));

      // WO-31 lists: the Outcome list (same for every type) and the checklist of each Request (its Standard Response, else the pasted Result, else none)
      var resolutions = tr("SELECT r_resolution_uu AS uu, r_resolution_id AS id, name FROM r_resolution WHERE isactive = 'Y' AND ad_client_id IN (?, 0) ORDER BY name, r_resolution_id", [proj.ad_client_id])
        .map(function (x) { return { id: x.uu || ('R' + x.id), name: x.name }; });
      function lines(text) { return String(text == null ? '' : text).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l !== ''; }); }
      function checklistOf(r) {
        var out = { source: 'none', lines: [] };
        if (r.r_standardresponse_id != null) { var sr = tr('SELECT responsetext FROM r_standardresponse WHERE r_standardresponse_id=?', [r.r_standardresponse_id])[0]; if (sr && lines(sr.responsetext).length) out = { source: 'response', lines: lines(sr.responsetext) }; }
        if (out.source === 'none' && r.r_status_id === ST.nw.r_status_id && lines(r.result).length) out = { source: 'result', lines: lines(r.result) };   // still New (the query above): legacy's pasted Standard Response
        log('§MISSION_CHECKLIST request=' + r.r_request_id + ' documentno=' + r.documentno + ' source=' + out.source + ' lines=' + out.lines.length);
        return out;
      }

      // (b) resolve every Request to elements first (a Request that resolves to none is skipped, listed with its reason)
      var work = [];
      reqs.forEach(function (r) {
        var cl = checklistOf(r);
        var prod = r.m_product_id == null ? null : rows(db, 'SELECT value FROM m_product WHERE m_product_id=?', [r.m_product_id])[0];
        var why = null, res = null;
        if (!prod || prod.value == null || prod.value === '') why = 'the Request has no product, so it names no element';
        else {
          res = elementsOf(String(prod.value), pushed);   // R2 marker: the resolve guard below
          if (res.kind === 'none') why = 'product "' + prod.value + '" is neither an element of this model nor a class in it';
          else if (!res.els.length) why = res.all.length && res.kind === 'class' && res.narrowed && !res.inSet ? 'no element of class ' + prod.value + ' is in the project\'s pushed set' : 'the element(s) have no storey or position in this model';
        }
        if (why) { skipped.push({ request: r.r_request_id, documentno: r.documentno, why: why }); log('§MISSION_PREPARE_SKIP request=' + r.r_request_id + ' documentno=' + r.documentno + ' why=' + why); return; }
        work.push({ r: r, res: res, value: String(prod.value), checklist: cl.lines });
      });

      // the rooms of every element, in one LocationAxis pass (the same pass the 4D programme files by)
      var roomOf = {}, axisN = 0, inGraph = 0;
      if (R.graph && window.LocationAxis && work.length) {
        var flat = []; work.forEach(function (w) { w.res.els.forEach(function (e) { flat.push({ guid: e.guid, cls: e.cls, base_z: e.z - (e.bz || 0) / 2, top_z: e.z + (e.bz || 0) / 2, x0: e.x - (e.bx || 0) / 2, x1: e.x + (e.bx || 0) / 2, y0: e.y - (e.by || 0) / 2, y1: e.y + (e.by || 0) / 2 }); }); });
        var ax = window.LocationAxis.derive(A.db, flat, { label: 'mission' });
        flat.forEach(function (e) { axisN++; var g = ax.locOf[e.guid], n = g && R.graph.nodesByGuid[g]; if (n && n.kind === 'room') { roomOf[e.guid] = g; inGraph++; } });
      }
      log('§MISSION_PREPARE_ROOMS elements=' + axisN + ' in_a_graph_room=' + inGraph + ' (the rest have no room of the graph: their path is the straight line)');

      // (c)+(d) tasks in order
      var cursor = opts.start && num(opts.start.x) && num(opts.start.y) && opts.start.storey != null
        ? { x: opts.start.x, y: opts.start.y, storey: String(opts.start.storey), room: roomAt(R, opts.start.x, opts.start.y, opts.start.storey) } : null;
      var startTxt = cursor ? cursor.x + ',' + cursor.y + ',' + cursor.storey + (cursor.room ? ' room=' + cursor.room : ' room=none') : 'none';
      var zKey = {};   // graph z -> storey name (every room node pins ONE walking height per storey, room_graph.js §WALK-Z)
      if (R.graph) Object.keys(R.graph.nodesByGuid).forEach(function (g) { var n = R.graph.nodesByGuid[g], z = isFinite(n.walkZ) ? n.walkZ : n.cz; if (n.storey && isFinite(z)) zKey[z.toFixed(3)] = n.storey; });
      function storeyAtZ(z) { var k = z.toFixed(3); if (zKey[k] != null) return levelName(zKey[k], z); var best = null, bd = Infinity; Object.keys(zKey).forEach(function (kk) { var d = Math.abs(Number(kk) - z); if (d < bd) { bd = d; best = zKey[kk]; } }); return levelName(best, z); }
      // WO-26: ONE MISSION PER ROLE. The Requests that resolved to elements are split by R_Request.AD_Role_ID (null = its own group "no role"), groups in the order their first Request comes in (a). Every group is walked on
      // its own: its own nearest-next chain starting from opts.start, its own seq 1..n, its own types, its own file (one person walks one mission). A batch whose Requests share one role (or none) is ONE group = the file as before.
      var groups = [], gIdx = {}, startCursor = cursor;
      work.forEach(function (w) { var key = w.r.ad_role_id == null ? '' : String(w.r.ad_role_id); if (!(key in gIdx)) { gIdx[key] = groups.length; groups.push({ key: key, role_id: key === '' ? null : Number(key), work: [], tasks: [], types: {}, prepared: [] }); } groups[gIdx[key]].work.push(w); });
      groups.forEach(function (g) {
      var seq = 0, types = g.types; cursor = startCursor;
      g.work.forEach(function (w) {
        var r = w.r, left = w.res.els.slice(), many = left.length > 1, uu = r.r_request_uu || ('R' + r.r_request_id);
        types[r.type_uu] = types[r.type_uu] || { name: r.type_name, radius_m: rad.value, form: null, resolutions: resolutions };
        while (left.length) {
          var pick = 0;
          if (!cursor) { left.forEach(function (e, i) { if (e.guid < left[pick].guid) pick = i; }); }
          else { var bd = Infinity; left.forEach(function (e, i) { var d = dist(cursor, e); if (d < bd || (d === bd && e.guid < left[pick].guid)) { bd = d; pick = i; } }); }
          var el = left.splice(pick, 1)[0], toRoom = roomOf[el.guid] || null, pts = null, kind = 'straight', hops = 0, from = cursor ? 'previous-spot' : 'none';
          if (cursor && cursor.room && toRoom) {
            var sp = null; try { sp = R.RG.shortestPath(R.graph, cursor.room, toRoom); } catch (e2) { sp = null; }
            if (sp) {
              var poly = sp.polyline || [];
              pts = [[cursor.x, cursor.y, cursor.storey]];
              poly.forEach(function (p) { pts.push([p.x, p.y, storeyAtZ(p.z)]); });
              pts.push([el.x, el.y, String(el.storey)]); kind = 'routed'; hops = sp.doors ? sp.doors.length : 0;
            }
          }
          if (!pts) {
            if (cursor) pts = [[cursor.x, cursor.y, cursor.storey], [el.x, el.y, String(el.storey)]];
            else { var rn = toRoom ? R.graph.nodesByGuid[toRoom] : null; from = rn ? 'room-centre' : 'element';
              pts = [rn ? [rn.cx, rn.cy, levelName(rn.storey, isFinite(rn.walkZ) ? rn.walkZ : rn.cz)] : [el.x, el.y, String(el.storey)], [el.x, el.y, String(el.storey)]]; }
          }
          seq++;
          var task = { id: many ? uu + '#' + el.guid : uu, documentno: r.documentno, type: r.type_uu, summary: r.summary, guid: el.guid, storey: String(el.storey), x: el.x, y: el.y, seq: seq, path: pts, path_kind: kind };
          if (w.checklist.length) task.checklist = w.checklist.slice();
          tasks.push(task); g.tasks.push(task);
          if (kind === 'routed') { counts.routed++; counts.hops += hops; } else counts.straight++;
          log('§MISSION_PREPARE_TASK seq=' + seq + ' request=' + r.r_request_id + ' guid=' + el.guid + ' storey=' + el.storey + ' path_kind=' + kind + ' hops=' + hops + ' path_pts=' + pts.length + ' from=' + from +
            ' room=' + (toRoom || 'none') + (cursor ? ' d_m=' + dist(cursor, el).toFixed(3) : ''));
          if (!w.prepared) { w.prepared = true; prepared.push(r.r_request_id); g.prepared.push(r.r_request_id); }
          cursor = { x: el.x, y: el.y, storey: String(el.storey), room: toRoom };
        }
      });
      });

      // the file
      var dbPath = String(A.DB_URL || '').split('?')[0].split('/').pop(), vTag = String(proj.description || '').indexOf(VPFX) === 0 ? String(proj.description).slice(VPFX.length) : null;
      var FIG = await A.projectFigures(projectId), materials = FIG.lines;   // Item 6 (C4): the "Material used" list IS the project's figures (one owner, A.projectFigures)
      log('§MISSION_PREPARE_LISTS resolutions=' + resolutions.length + ' materials=' + materials.length + ' checklists=' + work.filter(function (w) { return w.checklist.length; }).length + ' of ' + work.length + ' prepared-candidate requests');
      // one file per group (role). id: M-<project uu> when the batch is ONE group (as before), else M-<project uu>-role<AD_Role_ID> (a Request with no role: -norole). `role` = the AD_Role's name, absent for no role.
      var baseId = 'M-' + (proj.c_project_uu || ('P' + proj.c_project_id)), missions = [];
      groups.forEach(function (g) {
        var role = g.role_id == null ? null : (rows(db, 'SELECT name FROM ad_role WHERE ad_role_id=?', [g.role_id])[0] || {}).name || null;
        var meta = { id: groups.length === 1 ? baseId : baseId + '-' + (g.role_id == null ? 'norole' : 'role' + g.role_id), name: 'Site mission — ' + (proj.value || proj.name || proj.c_project_id),
          project: String(proj.value || proj.c_project_id), model: { db: dbPath, version: vTag }, materials: materials, figures_as_of: FIG.as_of };
        if (role) meta.role = role;
        var file = { v: 1, mission: meta, types: g.types, tasks: g.tasks };
        var ids = g.prepared.slice(), uus = ids.map(function (id) { var q = tr('SELECT r_request_uu AS uu FROM r_request WHERE r_request_id=?', [id])[0]; return q && q.uu ? q.uu : ('R' + id); });
        missions.push({ id: meta.id, role: role, role_id: g.role_id, mission: file, prepared: ids, requests: uus });
        log('§MISSION_GROUP mission=' + meta.id + ' role=' + (role || 'none') + ' role_id=' + (g.role_id == null ? 'none' : g.role_id) + ' requests=' + ids.length + ' tasks=' + g.tasks.length);
      });
      var mission = missions.length === 1 ? missions[0].mission : null;   // `mission` is the file when the batch has ONE role; with several, read `missions`
      var result = { mission: mission, missions: missions, prepared: prepared, skipped: skipped, counts: counts, project: proj.value, documentno: proj.value, start: startTxt };
      var line = function (extra) { log('§MISSION_PREPARE project=' + projectId + ' requests=' + reqs.length + ' prepared=' + result.prepared.length + ' skipped=' + skipped.length + ' tasks=' + tasks.length + ' routed=' + counts.routed + ' straight=' + counts.straight + ' start=' + startTxt + ' missions=' + missions.length + ' radius_m=' + radTxt + (extra || '')); };

      // validate BEFORE any status moves: EVERY file must load on the phone with refused=0 (TaskMission.validate is what loadMission calls); one bad file moves nothing
      function judge(mission) {
        var V = window.TaskMission.validate(mission, A.walkStoreyLevels);   // R1 marker
        var invalid = !V.ok || V.refused.length > 0;                        // R3 marker
        return { V: V, invalid: invalid };
      }
      var bad = null;
      missions.forEach(function (m) { var j = judge(m.mission); if (j.invalid && !bad) bad = j; });
      if (bad) {
        var V = bad.V, why = !V.ok ? 'the file is not valid (' + V.why + ')' : 'the file has ' + V.refused.length + ' refused task(s): ' + V.refused.map(function (x) { return x.id + ':' + x.why; }).join(',');
        result.prepared.forEach(function (id) { skipped.push({ request: id, why: 'not prepared — ' + why }); });
        result.prepared = []; result.error = why; result.invalid = true;
        line(' invalid=' + JSON.stringify(why)); return result;
      }
      if (!result.prepared.length) { line(' (nothing to prepare: no status moves)'); return result; }

      // the status move: ONE signed op group in the ERP's ledger, every prepared Request, the History row of each by the legacy rule (RequestChanged.requestOps)
      var all = [], moved = [];
      for (var i = 0; i < result.prepared.length; i++) {
        var d = opsFor(result.prepared[i], { r_status_id: ST.next.r_status_id });
        if (!d.ok) { result.prepared.forEach(function (id) { skipped.push({ request: id, why: 'not prepared - the status move failed: ' + d.error }); }); result.error = 'status move failed: ' + d.error; result.prepared = []; line(' status_move=REFUSED ' + JSON.stringify(d.error)); return result; }
        all = all.concat(d.ops); d.ops.forEach(function (o) { if (o.op_type === 'CRUD_CREATE' && o.table === 'r_requestaction') moved.push(true); });
      }
      var cr = await _RL.commit(all);
      if (!cr || !cr.committed) {
        var why = (cr && cr.reason) || 'not committed';
        result.prepared.forEach(function (id) { skipped.push({ request: id, why: 'not prepared - the status move failed: ' + why }); });
        result.error = 'status move failed: ' + why; result.prepared = []; line(' status_move=NOT_COMMITTED ' + JSON.stringify(why)); return result;
      }
      var saved = true;   // the ledger append IS the save (IndexedDB, signed)
      result.saved = saved; result.history = moved; result.gid = cr.gid;
      line(' status_move=' + ST.nw.name + '->' + ST.next.name + ' history_rows=' + moved.length + ' saved=' + saved);
      return result;
    };

    // ── WO-26: the mission reaches the phone ─────────────────────────────────────────────────────────────────────────
    // "Send to site": ONE mission file sealed as a team drop by the SAME path the Send-to-HQ drops use — the Send-to-HQ outbox (A._hq.outbox, entry label 'bim-mission'), flushed by A.flushHqOutbox (viewer/issues.js _flush:
    // TeamDrop.seal, newest team key, signed by this device). The file carries `kind:'mission'` (first key); the drop's sealed label says it too, so a phone lists missions without opening a part. Offline = the entry waits in the outbox.
    A.sendMission = async function (m) {
      var file = m && m.mission && m.mission.v === 1 ? m.mission : m, meta = file && file.mission, id = meta && meta.id, role = meta && meta.role || null, n = file && file.tasks ? file.tasks.length : 0;
      var res = { mission: id, role: role, tasks: n, sealed: false, queued: false, reason: '' };
      function say(t) { var o = document.getElementById('find-mission-result'); if (A.status) A.status.textContent = t; return o; }
      var done = function () { log('§MISSION_SEND mission=' + id + ' role=' + (role || 'none') + ' tasks=' + n + ' sealed=' + res.sealed + ' queued=' + res.queued + (res.reason ? ' reason=' + res.reason : '')); return res; };
      if (!file || file.v !== 1 || !id || !n) { res.reason = 'nothing-to-send'; return done(); }
      if (!A._hq || !A._hq.team || !(await A._hq.team())) { res.reason = 'unpaired'; return done(); }
      var safe = String(id).replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 60), body = Object.assign({ kind: 'mission' }, file);
      var f = new File([JSON.stringify(body)], 'mission_' + safe + '.json', { type: 'application/json' });
      var qid = await A._hq.outbox('put', { files: [f], label: 'bim-mission' }), fr = { sent: [], reason: '' };
      try { fr = await A.flushHqOutbox(); } catch (e) { fr.reason = 'error'; }
      if (fr.sent.indexOf(qid) >= 0) res.sealed = true;
      else if (fr.reason === 'nokey') { await A._hq.outbox('del', qid); res.reason = 'nokey'; }   // paired but no team key yet: a mission is never sent in plain text
      else { res.queued = true; res.reason = fr.reason || 'queued'; }
      return done();
    };
    A.sendMissions = async function (list) {
      var out = [], sealed = 0, queued = 0;
      for (var i = 0; i < list.length; i++) { var r = await A.sendMission(list[i]); out.push(r); if (r.sealed) sealed++; else if (r.queued) queued++; }
      var why = out.filter(function (r) { return !r.sealed && !r.queued; })[0];
      var t = !out.length ? 'No mission to send.' : why && why.reason === 'unpaired' ? 'Not paired with a team folder: the mission file was downloaded, nothing was sent.'
        : why ? 'Not sent: ' + why.reason + '.' : sealed + ' mission(s) sent to the site' + (queued ? ', ' + queued + ' will go when you are online' : '') + '.';
      if (queued && !sealed && !why) t = queued + ' mission(s) kept — they go to the site when you are online.';
      if (A.status) A.status.textContent = t;
      var o = document.getElementById('find-mission-send-note'); if (o) o.textContent = t;
      return out;
    };

    // "Get from team" applies a phone's pickup report: every Request of that mission that is STILL Prepared moves to On site, one History row each (RequestChanged). The pickup names its Requests
    // (`requests`: their R_Request_UUs, taken from the mission file the phone opened). A Request in any other status (already On site, or further) is left alone — applying the same pickup twice changes nothing.
    A.applyMissionPickup = async function (rep) {
      var res = { mission: rep && rep.mission, moved: 0, already: 0, missing: 0, history: [] };
      var db = await kernelDb(); await ledger();
      var G = await _RL.guard(); if (!G.ok) { res.refused = G.why; log('§MISSION_ONSITE mission=' + res.mission + ' REFUSED ' + G.why); return res; }
      var ST = await siteTask(db);
      if (!ST.onsite) throw new Error('the Site Task category has no status after ' + ST.next.name);
      var uus = (rep && Array.isArray(rep.requests) ? rep.requests : []).map(String).filter(function (x, i, a) { return a.indexOf(x) === i; });
      var all = [];
      uus.forEach(function (uu) {
        var q = tr('SELECT r_request_id AS id, r_status_id AS st FROM r_request WHERE r_request_uu = ?', [uu])[0];
        if (!q) { res.missing++; return; }
        if (Number(q.st) !== Number(ST.next.r_status_id)) { res.already++; return; }   // R2 marker: the "still Prepared" guard
        var d = opsFor(q.id, { r_status_id: ST.onsite.r_status_id });
        if (!d.ok) throw new Error('request ' + q.id + ': ' + d.error);
        all = all.concat(d.ops); res.moved++; res.history.push(true);
      });
      if (all.length) { var cr = await _RL.commit(all); if (!cr || !cr.committed) throw new Error('the pickup was not committed: ' + ((cr && cr.reason) || '?')); res.saved = true; }
      log('§MISSION_ONSITE mission=' + res.mission + ' moved=' + res.moved + ' already=' + res.already + (res.missing ? ' missing=' + res.missing : '') + ' history_rows=' + res.history.length + ' by=' + (rep && rep.by || 'none') + (res.moved ? ' saved=' + res.saved : ''));
      return res;
    };

    // ── WO-15: the report comes back ─────────────────────────────────────────────────────────────────────────────────
    // "Get from team" hands every task report (`kind:'task-report'`, outcome done|cannot) to A.applyMissionReport. ONE call path: erp/request_changed.js requestChanged — the Request's change, its History row (R_RequestAction)
    // and, because the change carries a Result, the Update row (R_RequestUpdate) all come from it, by RequestEventHandler.beforeSaveRequest (:109-219; the Update row :192-194 via MRequestUpdate(MRequest) which copies
    // ConfidentialTypeEntry, StartTime, EndTime, QtySpent, QtyInvoiced, M_ProductSpent_ID, Result from the request, MRequestUpdate.java:74-95; the Current Info block :198-215 then sets DateLastAction = Updated,
    // LastResult = Result and clears EndTime / Result). What this function sets on the Request before that call, and why:
    //   Result            the typed text, then the checklist ("[x] text" / "[ ] text", the task's order), then "photos: <file names in the drop>"; a class Request (task id R_Request_UU#guid) puts the element's GUID on the
    //                     FIRST line (that line is how the elements already done are counted); a `cannot` report starts "CANNOT PROCEED: <reason>" (the GUID of a class Request follows on the next line). A done report
    //                     with nothing typed gets the word "Done" so the event is still an Update row (MRequestUpdate.isNewInfo = Result != null, MRequestUpdate.java:97-100).
    //   R_Resolution_ID   the report's `resolution` (an R_Resolution UU); absent -> unchanged. Tracked in the History row (RequestEventHandler.java:~125).
    //   StartTime/EndTime the report's start / end, as server-local timestamps with milliseconds (MRequestUpdate copies them; the handler clears EndTime from the Request, :213).
    //   QtySpent, M_ProductSpent_ID  the report's spent {product UU, qty}; absent -> unchanged (tracked, :178-179).
    //   R_Status_ID       done + single element, or done + every element of a class Request done -> Reported (the status after On site); `cannot`, or some elements still open -> unchanged. A closed Request is never moved back.
    //   TaskStatus        class Request only: the R_Request TaskStatus list value (read from the Kernel's reference data, the column's own reference) of the highest percentage <= 100*done/total, and the 100% value only when all
    //                     are done (tracked, :185). total = the report's `of` (the tasks the mission holds for that Request).
    //   Status Closed -> CloseDate (MRequest.java beforeSave :767-769) is requestChanged's own port; Verify uses it.
    // DE-DUPLICATION: the Update row's R_RequestUpdate_UU is the report's own id = a UUID derived (SHA-256) from (author device key id, mission, task, `at`) — the same key idea as the Issue Log merge (src_kid, src_id).
    // A report whose id is already an Update row of the Kernel is NOT applied again: §REPORT_DUP.
    function _two(n) { return (n < 10 ? '0' : '') + n; }
    function stamp(iso) { var d = new Date(iso); if (isNaN(d.getTime())) return null; return d.getFullYear() + '-' + _two(d.getMonth() + 1) + '-' + _two(d.getDate()) + ' ' + _two(d.getHours()) + ':' + _two(d.getMinutes()) + ':' + _two(d.getSeconds()) + '.' + ('00' + d.getMilliseconds()).slice(-3); }
    async function reportUU(kid, rep) {
      var buf = new TextEncoder().encode([kid, rep.mission, rep.task, rep.at].join('|')), h = await crypto.subtle.digest('SHA-256', buf), x = Array.prototype.map.call(new Uint8Array(h), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
      return x.slice(0, 8) + '-' + x.slice(8, 12) + '-5' + x.slice(13, 16) + '-8' + x.slice(17, 20) + '-' + x.slice(20, 32);
    }
    var GUID_LINE = /^[0-9A-Za-z_$]{22}$/;
    function idByUU(db, table, uuCol, idCol, v, prefix) { if (v == null || v === '') return null; var sq = 'SELECT ' + idCol + ' AS id FROM ' + table + ' WHERE ' + uuCol + ' = ?', r = (/^r_/.test(table) ? tr(sq, [String(v)]) : rows(db, sq, [String(v)]))[0]; if (r) return r.id; var m = new RegExp('^' + prefix + '(\\d+)$').exec(String(v)); return m ? Number(m[1]) : null; }
    // the R_Request TaskStatus list (the column's own reference): [{ value, pct }] ascending
    function taskStatusList(db) {
      var ref = rows(db, "SELECT c.ad_reference_value_id AS ref FROM ad_column c WHERE c.columnname = 'TaskStatus' AND c.ad_table_id = (SELECT ad_table_id FROM ad_table WHERE tablename = 'R_Request')")[0];
      return (ref ? rows(db, "SELECT value, name FROM ad_ref_list WHERE ad_reference_id = ? AND isactive = 'Y'", [ref.ref]) : []).map(function (l) { var m = /(\d+)\s*%/.exec(l.name); return { value: l.value, pct: m ? Number(m[1]) : null }; })
        .filter(function (l) { return l.pct != null; }).sort(function (a, b) { return a.pct - b.pct; });
    }
    A.applyMissionReport = async function (rep, o) {
      o = o || {};
      var out = { task: rep && rep.task, outcome: rep && rep.outcome, dup: false, refused: null };
      function refuse(why) { out.refused = why; log('§REPORT_REFUSED task=' + (rep && rep.task) + ' why=' + why); return out; }
      if (!rep || typeof rep.task !== 'string' || (rep.outcome !== 'done' && rep.outcome !== 'cannot')) return refuse('not a task report');
      var db = await kernelDb(); await ledger();
      var G = await _RL.guard(); if (!G.ok) return refuse(G.why);
      var ST = await siteTask(db);
      if (!ST.reported) throw new Error('the Site Task category has no Reported status');
      var uu = rep.task.split('#')[0], many = rep.task.indexOf('#') > 0, guid = many ? rep.task.slice(rep.task.indexOf('#') + 1) : (rep.guid || null);
      var q = tr('SELECT * FROM r_request WHERE r_request_uu = ?', [uu])[0];
      if (!q) return refuse('no Request ' + uu);
      var upUU = await reportUU(o.kid || '', rep);
      if (tr('SELECT 1 AS x FROM r_requestupdate WHERE r_requestupdate_uu = ?', [upUU]).length) {   // R1 marker: the de-duplication
        log('§REPORT_DUP request=' + q.r_request_id + ' task=' + rep.task); out.dup = true; out.request = q.r_request_id; out.request_uu = uu; return out;
      }
      var cannot = rep.outcome === 'cannot', typed = rep.answers && rep.answers.result != null ? String(rep.answers.result).trim() : '', L = [];
      if (cannot) L.push('CANNOT PROCEED: ' + String(rep.reason || '').trim());
      if (many && guid) L.push(guid);
      if (!cannot && typed) L.push(typed);
      (Array.isArray(rep.checklist) ? rep.checklist : []).forEach(function (c) { if (c && c.text != null) L.push((c.done ? '[x] ' : '[ ] ') + c.text); });
      var photos = Array.isArray(o.photos) ? o.photos : (Array.isArray(rep.photos) ? rep.photos : []);
      if (photos.length) L.push('photos: ' + photos.join(', '));
      var fallback = !L.length; if (fallback) L.push('Done');
      var ch = { result: L.join('\n') };
      var resId = idByUU(db, 'r_resolution', 'r_resolution_uu', 'r_resolution_id', rep.resolution, 'R'); if (resId != null) ch.r_resolution_id = resId;
      if (rep.start && stamp(rep.start)) ch.starttime = stamp(rep.start);
      if (rep.end && stamp(rep.end)) ch.endtime = stamp(rep.end);
      if (rep.spent && rep.spent.product != null) {
        var pid = idByUU(db, 'm_product', 'm_product_uu', 'm_product_id', rep.spent.product, 'P');
        if (pid != null && isFinite(Number(rep.spent.qty))) { ch.m_productspent_id = pid; ch.qtyspent = Number(rep.spent.qty); }
      }
      var d = null, n = null, tsv = null, open = (tr('SELECT isclosed FROM r_status WHERE r_status_id = ?', [q.r_status_id])[0] || {}).isclosed !== 'Y';
      if (!cannot) {
        var allDone = true;
        if (many) {   // a class Request: the elements already done = the distinct GUID first lines of its Update rows (not a CANNOT PROCEED one), plus this one
          var seen = {}; seen[guid] = 1;
          tr('SELECT result FROM r_requestupdate WHERE r_request_id = ?', [q.r_request_id]).forEach(function (u) { var f = String(u.result == null ? '' : u.result).split('\n')[0].trim(); if (GUID_LINE.test(f)) seen[f] = 1; });
          d = Object.keys(seen).length; n = Math.max(Number(rep.of) || 1, d);
          allDone = d >= n;   // R2 marker: the "all elements done" rule
          var lst = taskStatusList(db), real = 100 * d / n, pick = null;
          lst.forEach(function (l) { if (allDone ? l.pct === 100 : (l.pct < 100 && l.pct <= real)) pick = l; });
          if (pick) { ch.taskstatus = pick.value; tsv = pick.value; }
        }
        if (allDone && open && Number(q.r_status_id) !== Number(ST.reported.r_status_id)) ch.r_status_id = ST.reported.r_status_id;
      }
      var dd = opsFor(q.r_request_id, ch, { update_uu: upUU });
      if (!dd.ok) throw new Error('request ' + q.r_request_id + ': ' + dd.error);
      var cr = await _RL.commit(dd.ops); if (!cr || !cr.committed) throw new Error('the report was not committed: ' + ((cr && cr.reason) || '?'));
      var m = { ok: true, update_id: dd.ops.some(function (o) { return o.table === 'r_requestupdate'; }) ? 1 : null, action_id: dd.ops.some(function (o) { return o.table === 'r_requestaction'; }) ? 1 : null };
      var now = tr('SELECT s.name AS sname, s.isclosed AS closed FROM r_request r JOIN r_status s ON s.r_status_id = r.r_status_id WHERE r.r_request_id = ?', [q.r_request_id])[0] || {};
      out.request = q.r_request_id; out.request_uu = uu; out.documentno = q.documentno; out.summary = q.summary; out.guid = guid || rep.guid || null; out.status = now.sname; out.taskstatus = tsv; out.done = d; out.of = n; out.update_id = m.update_id; out.action_id = m.action_id;
      out.project = (rows(db, 'SELECT value FROM c_project WHERE c_project_id = ?', [q.c_project_id])[0] || {}).value || null;
      log('§REPORT_APPLY request=' + q.r_request_id + ' task=' + rep.task + ' outcome=' + rep.outcome + ' update_rows=' + (m.update_id != null ? 1 : 0) + ' status=' + now.sname + ' taskstatus=' + (tsv == null ? 'none' : tsv) + (d != null ? ' done=' + d + '/' + n : '') + (fallback ? ' result=fallback' : '') + ' photos=' + photos.length);
      return out;
    };
    // "Verify": a Reported Request -> Verified (the closed, final status). requestChanged sets CloseDate for a closed status (MRequest.java beforeSave :767-769) and Processed for a final close (:770-771).
    A.verifyRequest = async function (uu) {
      var db = await kernelDb(); await ledger();
      var out = { ok: false };
      var G = await _RL.guard(); if (!G.ok) { out.why = 'refused'; out.refused = G.why; return out; }
      var ST = await siteTask(db);
      if (!ST.reported || !ST.verified) throw new Error('the Site Task category has no Verified status');
      var q = tr('SELECT * FROM r_request WHERE r_request_uu = ?', [uu])[0];
      if (!q || Number(q.r_status_id) !== Number(ST.reported.r_status_id)) { log('§REQUEST_VERIFY request=' + (q ? q.r_request_id : 'none') + ' REFUSED not Reported'); out.why = q ? 'not-reported' : 'no-request'; return out; }
      var d = opsFor(q.r_request_id, { r_status_id: ST.verified.r_status_id });
      if (!d.ok) throw new Error('request ' + q.r_request_id + ': ' + d.error);
      var cr = await _RL.commit(d.ops); if (!cr || !cr.committed) throw new Error('the verification was not committed: ' + ((cr && cr.reason) || '?'));
      var r = tr('SELECT closedate, processed FROM r_request WHERE r_request_id = ?', [q.r_request_id])[0] || {};
      log('§REQUEST_VERIFY request=' + q.r_request_id + ' status=' + ST.verified.name + ' closedate=' + (r.closedate ? 'set' : 'none') + ' processed=' + r.processed + ' history_row=' + d.ops.filter(function (o) { return o.table === 'r_requestaction'; }).length);
      out.ok = true; out.status = ST.verified.name; out.request = q.r_request_id; out.closedate = r.closedate || null; return out;
    };

    // WO-15: a site task that came back is ONE row of the Issue Log (key = the author device + 'task:<task id>', like every merged row): its Request's status as HQ's Kernel holds it, open until Verified.
    A._upsertTaskRow = async function (t) {
      var ap = t.ap || {}, key = 'task:' + t.task, all = await A._getAllIssues(), have = null;
      all.forEach(function (r) { if (r.src_kid === t.kid && r.src_id === key) have = r; });
      var row = have || {};
      row.kind = 'task'; row.request_uu = ap.request_uu; row.task = t.task; row.documentno = ap.documentno || ''; row.element_class = 'Site task'; row.element_name = ap.summary || ap.documentno || '';
      row.element_guid = ap.guid || ''; row.building = ap.project || ''; row.outcome = t.outcome; row.req_status = ap.status; row.status = ap.status === 'Verified' ? 'fixed' : 'open';
      row.timestamp = t.at || new Date().toISOString(); row.src_kid = t.kid; row.src_id = key; row.src_code = String(t.kid).slice(0, 4).toUpperCase() + '-' + String(t.kid).slice(4, 8).toUpperCase(); row.src_drop = t.drop;
      row.notes = (t.outcome === 'cannot' ? 'cannot proceed' : 'done') + (ap.done != null ? ' · ' + ap.done + '/' + ap.of + ' elements' : '');
      var db = await A._openIssuesDB(), tx = db.transaction('issues', 'readwrite'); tx.objectStore('issues').put(row);
      await new Promise(function (ok, no) { tx.oncomplete = ok; tx.onerror = function () { no(tx.error); }; }); db.close();
      console.log('§TASK_ROW request=' + ap.request_uu + ' task=' + t.task + ' status=' + ap.status + ' issue_status=' + row.status);
      return row;
    };
    A._verifyTaskRow = async function (iss) {   // the Verify action of a Reported task row (HQ only)
      var r = await A.verifyRequest(iss.request_uu);
      if (r.ok) { iss.req_status = r.status; iss.status = 'fixed'; var db = await A._openIssuesDB(), tx = db.transaction('issues', 'readwrite'); tx.objectStore('issues').put(iss);
        await new Promise(function (ok, no) { tx.oncomplete = ok; tx.onerror = function () { no(tx.error); }; }); db.close(); }
      A._renderIssueList(); return r;
    };

    // ══ PICK AS A MISSION (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "PICK AS A MISSION", owner 2026-12-09; witness viewer/tests/witness_pick_mission.js W-PICK-MISSION) ══════════════════════════════════
    // The pick walk's movement is an ordinary ERP Inventory Move (M_Movement + M_MovementLine, AD_Table 323), drafted and completed in the ERP's own ledger by the ERP's own model layer (erp/model_layer.js Trx,
    // erp/model_movement.js MMovement.completeIt). ONE "Pick Task" Request points at it (R_Request.AD_Table_ID + Record_ID, the JOB = REQUEST RULE's generic link); each pick is ONE Update of it. The mission file is the
    // WO-24 file (the same prepare path as the Project Order's, a second source): one task per movement line in WHRoute order, spot = the bin's centre in the open warehouse model (guid == m_locator_id), `pick` = the line.
    // The phone walks it by voice or finger (viewer/wh_walk.js) and reports; it writes NO stock and no ledger op. HQ applies the report: an Update per pick, the lines' MovementQty = the picked qty, then Complete
    // through MMovement.completeIt (stock + M_Transaction are the ERP's, never the walk's fold), then the Request moves to Reported. Applying the same report twice changes nothing (the Update UU is the report's own key).
    var PICK_TYPE_UU = '12d66fa5-aeca-478f-9327-b2a9bd50c5b0';   // R_RequestType "Pick Task" (erp/ad_site_task_overlay.js)
    var AD_TABLE_MOVEMENT = 323;                                  // AD_Table M_Movement
    function tl(key, repl, dflt) { return typeof window._trl === 'function' ? window._trl(key, repl, dflt) : Object.keys(repl || {}).reduce(function (s, k) { return s.replace('{' + k + '}', repl[k]); }, dflt); }
    function mlOf() { var ML = window.ModelLayer; if (!ML || !ML.Trx || !ML.save || !ML.runWorkflow) throw new Error('the ERP model layer is not loaded (erp/model_layer.js, erp/model_movement.js)'); return ML; }
    function mlEnv(l) {   // the Trx env of the signed-in ERP user (the host's _modelEnv, erp/crud_overlay.js): client/org/user/role, today, the clock, the std defaults of a created row
      var d = new Date(), day = d.getFullYear() + '-' + _two(d.getMonth() + 1) + '-' + _two(d.getDate());
      return { client: l.clientId, org: l.orgId, user: l.actor, role: l.roleId || 0, date: day + ' 00:00:00', now: day + ' ' + _two(d.getHours()) + ':' + _two(d.getMinutes()) + ':' + _two(d.getSeconds()), nowMillis: d.getTime(),
        std: { actor: l.actor, clientId: l.clientId, orgId: l.orgId }, uuid: function () { return crypto.randomUUID(); } };
    }
    function mlTrx(C) { return new C.ML.Trx(function (s, p) { return _RL.rows(s, p || []); }, C.env); }   // the model reads the ERP as the ERP shows it: base + signed tip
    var _rowLogged = false;
    async function logRowBytes() {   // PERF BUDGET (CLAUDE.md): what the `pickmodel` lazy row added to this tab - the files' bytes (read back from the HTTP cache the loader just filled) and the JS heap now; once per page
      if (_rowLogged) return; var row = A.lazy && A.lazy.rows && A.lazy.rows.pickmodel; if (!row || typeof fetch !== 'function') return; _rowLogged = true;
      var n = 0, b = 0;
      await Promise.all(row.src.map(function (src) { return fetch(src, { cache: 'force-cache' }).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (ab) { if (ab) { n++; b += ab.byteLength; } }, function () { /* not measured */ }); }));
      log('§PICK_MODEL_ROW files=' + row.src.length + ' measured=' + n + ' bytes=' + b + ' heap_mb=' + (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 'n/a') + ' (the ERP model chain + posting chain, HQ only, loaded on the first pick draft / report)');
    }
    async function pickCtx(what) {
      await logRowBytes();
      var db = await kernelDb(); await ledger();
      var G = await _RL.guard(); if (!G.ok) { log('§PICK_' + what + ' REFUSED ' + G.why); return { refused: G.why }; }
      var ST = await siteTask(db), type = tr('SELECT r_requesttype_id AS id FROM r_requesttype WHERE r_requesttype_uu = ?', [PICK_TYPE_UU])[0];
      if (!type) throw new Error('the Request Type "Pick Task" is not in the ERP store');
      return { db: db, ST: ST, type: type, who: G.who, ML: mlOf(), env: mlEnv(G.who) };
    }
    async function commitModel(ops, what) {   // the model layer's op group through the ONE ledger funnel
      var cr = await _RL.commit(ops); if (!cr || !cr.committed) throw new Error(what + ' was not committed: ' + ((cr && cr.reason) || '?'));
      return cr;
    }

    // the walk's own draft rule (EXTRACTED, viewer/wh_walk.js draftPick before this order): GardenWorld holds no drafted movement, so the lines are min(m_movementline 100's qty, qtyonhand) of the three
    // stocked bins; the ERP document is written HERE, in the ERP's ledger, not in the walk's own op log.
    A.pickDraftLines = async function () {
      var db = await kernelDb(); await ledger();
      var seedQ = tr('SELECT movementqty AS q FROM m_movementline WHERE m_movementline_id = 100')[0], to = tr("SELECT m_locator_id AS id FROM m_locator WHERE value = 'HQ Transit'")[0];
      if (!seedQ || !to) return [];
      return tr('SELECT m_product_id, m_locator_id, qtyonhand FROM m_storageonhand WHERE (m_locator_id = 101 AND m_product_id IN (123, 127)) OR (m_locator_id = 102 AND m_product_id = 123) ORDER BY m_locator_id, m_product_id')
        .map(function (r, i) { return { line: (i + 1) * 10, m_product_id: r.m_product_id, qty: Math.min(Number(seedQ.q), Number(r.qtyonhand)), m_locator_id: r.m_locator_id, m_locatorto_id: to.id }; });
    };
    // draftPickMovement(lines) -> { ok, movement:{id, documentno}, lines } | { ok:false, error|refused }   ONE signed group: the header (DocumentNo from the sequence, the doc type from MMovement.beforeSave) + its lines
    A.draftPickMovement = async function (lines, o) {
      o = o || {};
      if (!lines || !lines.length) return { ok: false, error: 'no lines to move' };
      var C = await pickCtx('DRAFT'); if (C.refused) return { ok: false, refused: C.refused };
      var ML = C.ML, trx = mlTrx(C), h = ML.save(trx, 'm_movement', null, ML.newPO(trx, 'm_movement', { m_movement_uu: crypto.randomUUID(), movementdate: C.env.date.slice(0, 10), description: o.description || 'Pick walk' }));
      if (!h.ok) { log('§PICK_DRAFT movement REFUSED ' + h.error); return { ok: false, error: h.error }; }
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i], r = ML.save(trx, 'm_movementline', null, ML.newPO(trx, 'm_movementline', { m_movement_id: h.row.m_movement_id, line: l.line, m_product_id: l.m_product_id, m_locator_id: l.m_locator_id, m_locatorto_id: l.m_locatorto_id, movementqty: l.qty }));
        if (!r.ok) { log('§PICK_DRAFT line ' + l.line + ' REFUSED ' + r.error); return { ok: false, error: r.error }; }
      }
      var ops = trx.groupOps(), cr = await commitModel(ops, 'the pick draft');
      var mv = tr('SELECT m_movement_id AS id, documentno FROM m_movement WHERE m_movement_uu = ?', [h.row.m_movement_uu])[0];   // the ledger mints the id: read it back by the row's own UU
      log('§PICK_DRAFT movement=' + (mv && mv.id) + ' documentno=' + h.row.documentno + ' lines=' + lines.length + ' ops=' + ops.length + ' gid=' + cr.gid + ' (ONE signed group)');
      return { ok: true, movement: mv, lines: lines.length, gid: cr.gid };
    };

    // prepareMovementMission(movementId, { radius_m }) -> { mission, request, movement, tasks, skipped, created } | { error }   needs the warehouse model open (the bins' centres + the walk tree)
    A.prepareMovementMission = async function (movementId, o) {
      o = o || {}; var skipped = [];
      var fail = function (msg) { log('§PICK_PREPARE movement=' + movementId + ' ERROR ' + msg); return { mission: null, skipped: skipped, error: msg }; };
      var C = await pickReady(fail, skipped); if (!C.type) return C;
      var mv = tr('SELECT * FROM m_movement WHERE m_movement_id = ?', [movementId])[0];
      if (!mv) return fail('no Inventory Move ' + movementId);
      if (mv.docstatus !== 'DR') return fail('Inventory Move ' + mv.documentno + ' is ' + mv.docstatus + ', only a Drafted move can be picked');
      var lines = tr('SELECT * FROM m_movementline WHERE m_movement_id = ? AND isactive = \'Y\' ORDER BY line, m_movementline_id', [movementId]).map(function (l) { return { m_movementline_id: l.m_movementline_id, line: l.line, m_product_id: l.m_product_id, qty: Number(l.movementqty), m_locator_id: l.m_locator_id, m_locatorto_id: l.m_locatorto_id }; });
      if (!lines.length) return fail('Inventory Move ' + mv.documentno + ' has no lines');
      var existing = tr('SELECT * FROM r_request WHERE ad_table_id = ? AND record_id = ? AND r_requesttype_id = ? AND isactive = \'Y\' ORDER BY r_request_id', [AD_TABLE_MOVEMENT, movementId, C.type.id])[0];
      var res = await buildPickMission(C, { tag: 'movement=' + movementId, id: 'M-PICK-' + (mv.m_movement_uu || mv.m_movement_id), documentno: mv.documentno, what: 'Inventory Move', lines: lines, existing: existing,
        missionFields: { movement: { id: mv.m_movement_id, documentno: mv.documentno } }, link: { ad_table_id: AD_TABLE_MOVEMENT, record_id: movementId } }, o, skipped, fail);
      if (res.mission) res.movement = { id: movementId, documentno: mv.documentno };
      return res;
    };
    async function pickReady(fail, skipped) {   // the warehouse model + the route verb + the ERP context a pick mission needs
      if (!A.db || !A.dbQuery) return fail('no model is open');
      if (!window.TaskMission || !window.TaskMission.validate) await A.lazy('tasks');
      if (!window.WHRoute && A.shard) { try { await A.shard('warehouse', 'mission'); } catch (e) { /* said below */ } }   // SHARD: the route verb rides the warehouse lazy row
      if (!window.WHRoute) return fail('viewer/wh_route.js is not loaded');
      if (!(A.walkStoreyLevels && A.walkStoreyLevels.length) && typeof A.cacheStoreyLevels === 'function') A.cacheStoreyLevels();
      var C = await pickCtx('PREPARE'); if (C.refused) return { mission: null, skipped: skipped, error: C.refused, refused_login: true };
      return C;
    }
    function walkTree() { return window.WHRoute.treeFromBom(A.dbQuery('SELECT bom_id, child_product_id, role, ordinal, element_ref FROM m_bom_line').map(function (r) { return { bom_id: r[0], child_product_id: r[1], role: r[2], ordinal: r[3], element_ref: r[4] }; })); }
    // ONE builder of a pick mission for any business record (an Inventory Move's lines, a Project's issue lines): the route order, the WO-24 file, ONE Pick Task Request (found again, never a second)
    //   src = { tag, id, documentno, what, lines:[{ m_movementline_id (the line's own id), line, m_product_id, qty, m_locator_id, m_locatorto_id }], existing, missionFields, link (the Request's link columns) }
    async function buildPickMission(C, src, o, skipped, fail) {
      var rad = A.missionRadius(o.radius_m); if (!rad.ok) return fail(rad.why);
      var tree = walkTree(), steps = window.WHRoute.route(src.lines, tree, { lineKey: function (l) { return l.line; } }), tasks = [], cursor = null, existing = src.existing;
      var reqUU = existing ? existing.r_request_uu : crypto.randomUUID(), reqNo = existing ? existing.documentno : null, nameOf = {}, binOf = {}, ablOf = {};
      steps.forEach(function (s) {
        var l = s.line, el = A.dbQuery(ELSQL + 'WHERE m.guid = ?', [String(s.m_locator_id)]).map(elObj)[0];
        if (s.unroutable || !el || !positioned(el)) { skipped.push({ line: l.m_movementline_id, why: 'bin ' + s.m_locator_id + ' is not in this model' }); log('§PICK_PREPARE_SKIP line=' + l.m_movementline_id + ' bin=' + s.m_locator_id + ' why=not-in-model'); return; }
        if (!(l.m_product_id in nameOf)) nameOf[l.m_product_id] = (tr('SELECT name FROM m_product WHERE m_product_id = ?', [l.m_product_id])[0] || {}).name || ('#' + l.m_product_id);
        if (!(l.m_locator_id in binOf)) { var lr = tr('SELECT value, x, y, z FROM m_locator WHERE m_locator_id = ?', [l.m_locator_id])[0] || {}; binOf[l.m_locator_id] = lr.value || String(l.m_locator_id); ablOf[l.m_locator_id] = window.WHRoute.ablOf(tree, l.m_locator_id, window.WHRoute.realLevel(lr)); }   // LOCATOR OVERLAY: the ABL label rides in the file (PHONE MEMORY GUARD 2)
        var here = [el.x, el.y, String(el.storey)], from = cursor || here;
        tasks.push({ id: reqUU + '#' + l.m_movementline_id, documentno: reqNo || src.documentno, type: PICK_TYPE_UU, summary: 'Pick ' + l.qty + ' ' + nameOf[l.m_product_id] + ' at ' + binOf[l.m_locator_id], guid: String(s.m_locator_id), storey: String(el.storey), x: el.x, y: el.y, seq: tasks.length + 1,
          path: [from, here], path_kind: 'straight', pick: { line: l.m_movementline_id, line_no: l.line, product: l.m_product_id, product_name: nameOf[l.m_product_id], qty: l.qty, bin: String(l.m_locator_id), bin_name: binOf[l.m_locator_id], abl: ablOf[l.m_locator_id] || null, to: l.m_locatorto_id || null } });
        cursor = here;
      });
      if (!tasks.length) return fail('no line of ' + src.what + ' ' + src.documentno + ' has a bin in this model');
      var dbPath = String(A.DB_URL || '').split('?')[0].split('/').pop();
      var file = { v: 1, mission: Object.assign({ id: src.id, name: 'Pick — ' + src.documentno, kind: 'pick', project: String(src.documentno), model: { db: dbPath, version: null }, request: reqUU }, src.missionFields), types: {}, tasks: tasks };
      file.types[PICK_TYPE_UU] = { name: 'Pick Task', radius_m: rad.value, form: null, resolutions: [] };
      var V = window.TaskMission.validate(file, A.walkStoreyLevels);
      if (!V.ok || V.refused.length) return fail(!V.ok ? 'the file is not valid (' + V.why + ')' : 'the file has ' + V.refused.length + ' refused task(s): ' + V.refused.map(function (x) { return x.id + ':' + x.why; }).join(','));
      var made = false;
      if (!existing) {   // ONE Request for the record (a second prepare of the same record finds it again, never a second): Prepared, linked by the record's own link (JOB = REQUEST RULE)
        var ML = C.ML, trx = mlTrx(C), r = ML.save(trx, 'r_request', null, ML.newPO(trx, 'r_request', Object.assign({ r_request_uu: reqUU, r_requesttype_id: C.type.id, r_status_id: C.ST.next.r_status_id, summary: 'Pick ' + src.documentno + ' (' + tasks.length + ' stop' + (tasks.length === 1 ? '' : 's') + ')',
          confidentialtype: 'C', confidentialtypeentry: 'C', priority: '5', priorityuser: '5', duetype: '7', isescalated: 'N', isselfservice: 'N', isinvoiced: 'N', processed: 'N', salesrep_id: C.env.user }, src.link)));
        if (!r.ok) return fail('the Request was refused: ' + r.error);
        await commitModel(trx.groupOps(), 'the Pick Task Request'); made = true;
        reqNo = r.row.documentno; tasks.forEach(function (t) { t.documentno = reqNo; });
      }
      log('§PICK_PREPARE ' + src.tag + ' documentno=' + src.documentno + ' request=' + reqUU + (made ? ' created' : ' found') + ' tasks=' + tasks.length + ' skipped=' + skipped.length + ' order=[' + tasks.map(function (t) { return t.guid; }).join(',') + '] link=' + JSON.stringify(src.link));
      return { mission: file, request: reqUU, tasks: tasks.length, skipped: skipped, created: made };
    }
    // the pick lens at HQ: the Drafted Inventory Move to pick (the first one that has lines), else the walk's own draft written into the ERP; then its mission
    A.preparePickMission = async function (o) {
      o = o || {};
      var C = await pickCtx('PREPARE'); if (C.refused) return { mission: null, skipped: [], error: C.refused, refused_login: true };
      var mv = o.movementId ? { id: o.movementId } : tr("SELECT m_movement_id AS id FROM m_movement WHERE docstatus = 'DR' AND isactive = 'Y' AND EXISTS (SELECT 1 FROM m_movementline l WHERE l.m_movement_id = m_movement.m_movement_id) ORDER BY m_movement_id")[0], drafted = null;
      if (!mv) {
        var lines = await A.pickDraftLines(); drafted = await A.draftPickMovement(lines);
        if (!drafted.ok) return { mission: null, skipped: [], error: drafted.refused || drafted.error };
        mv = drafted.movement;
      }
      var res = await A.prepareMovementMission(mv.id, o); res.drafted = !!drafted; return res;
    };

    // applyPickReport(report, { kid }) -> { ok, picks, applied, dup, completed, status, ... }   report = { v:1, kind:'pick-report', mission, request (R_Request_UU), picks:[{ task, line (M_MovementLine_ID), qty }], at, by }
    A.applyPickReport = async function (rep, o) {
      o = o || {};
      var out = { request: rep && rep.request, picks: 0, applied: 0, dup: 0, completed: false, refused: null };
      function refuse(why) { out.refused = why; log('§PICK_REPORT_REFUSED request=' + (rep && rep.request) + ' why=' + why); return out; }
      if (!rep || !Array.isArray(rep.picks) || !rep.picks.length || typeof rep.request !== 'string' || !rep.mission || !rep.at) return refuse('not a pick report');
      var C = await pickCtx('REPORT'); if (C.refused) return refuse(C.refused);
      var q = tr('SELECT * FROM r_request WHERE r_request_uu = ?', [rep.request])[0];
      if (!q) return refuse('no Request ' + rep.request);
      if (Number(q.r_requesttype_id) === Number(C.type.id) && q.c_project_id && !Number(q.ad_table_id || 0)) return applyProjectPicks(rep, o, C, q, out, refuse);   // CONSTRUCTION CHAIN: the pick served a Project = Issue to Project
      if (Number(q.r_requesttype_id) !== Number(C.type.id) || Number(q.ad_table_id) !== AD_TABLE_MOVEMENT || q.record_id == null) return refuse('Request ' + q.documentno + ' is not a Pick Task of an Inventory Move');
      var mv = tr('SELECT * FROM m_movement WHERE m_movement_id = ?', [q.record_id])[0];
      if (!mv) return refuse('the Inventory Move of Request ' + q.documentno + ' is gone');
      var byLine = {}; tr('SELECT * FROM m_movementline WHERE m_movement_id = ?', [mv.m_movement_id]).forEach(function (l) { byLine[l.m_movementline_id] = l; });
      for (var i = 0; i < rep.picks.length; i++) {
        var pk = rep.picks[i];
        if (!pk || typeof pk.task !== 'string' || !byLine[pk.line] || !(Number(pk.qty) >= 0) || Number(pk.qty) > Number(byLine[pk.line].movementqty)) return refuse('pick ' + i + ' is not a line of ' + mv.documentno + ' or its quantity is more than asked');   // never over-pick
      }
      out.picks = rep.picks.length; out.movement = mv.m_movement_id; out.documentno = mv.documentno;
      // 1) one Update per pick (Result = "<qty> <product> picked at <bin>" [+ " (short, <rest> open)"]); the Update's UU is the report's own key = the de-duplication
      await pickUpdates(rep, q, o, out, function (p) {
        var l = byLine[p.line], qty = Number(p.qty), asked = Number(l.movementqty);
        var pn = (tr('SELECT name FROM m_product WHERE m_product_id = ?', [l.m_product_id])[0] || {}).name || ('#' + l.m_product_id), bn = (tr('SELECT value FROM m_locator WHERE m_locator_id = ?', [l.m_locator_id])[0] || {}).value || String(l.m_locator_id);
        return qty + ' ' + pn + ' picked at ' + bn + (qty < asked ? ' (short, ' + (asked - qty) + ' open)' : '');
      });
      // 2) the lines' MovementQty = the picked qty, then the ERP's own Complete (MMovement.completeIt) - ONE group; a line picked at 0 is dropped from the move (a move line may not be 0)
      if (mv.docstatus === 'DR' && out.applied > 0) {
        var ML = C.ML, trx = mlTrx(C), keep = 0, bad = null;
        rep.picks.forEach(function (p) {
          if (bad) return; var l = byLine[p.line], qty = Number(p.qty);
          if (qty === 0) { ML.remove(trx, 'm_movementline', trx.get('m_movementline', l.m_movementline_id), { fk: true }); return; }
          keep++; if (qty !== Number(l.movementqty)) { var s = ML.save(trx, 'm_movementline', trx.get('m_movementline', l.m_movementline_id), { movementqty: qty }); if (!s.ok) bad = s.error; }
        });
        var wf = !bad && keep ? ML.runWorkflow(trx, 'm_movement', mv.m_movement_id, 'CO') : null;
        if (bad || !keep || !wf || wf.ok === false) { out.complete_refused = bad || (keep ? (wf && (wf.msg || wf.error)) : 'nothing was picked') || 'refused'; log('§PICK_APPLY request=' + q.r_request_id + ' movement=' + mv.documentno + ' complete=REFUSED ' + JSON.stringify(out.complete_refused)); }
        else { var cr = await commitModel(trx.groupOps(), 'the Complete'); out.completed = true; out.gid = cr.gid; }
      }
      // 3) the Request to Reported once the move is Complete (a refused Complete stays with the office, Prepared)
      var now = tr('SELECT docstatus FROM m_movement WHERE m_movement_id = ?', [mv.m_movement_id])[0] || {}; out.docstatus = now.docstatus;
      var open = (tr('SELECT isclosed FROM r_status WHERE r_status_id = ?', [q.r_status_id])[0] || {}).isclosed !== 'Y';
      if (now.docstatus === 'CO' && open && C.ST.reported && Number(q.r_status_id) !== Number(C.ST.reported.r_status_id)) {
        var d2 = opsFor(q.r_request_id, { r_status_id: C.ST.reported.r_status_id }); if (!d2.ok) throw new Error('request ' + q.r_request_id + ': ' + d2.error);
        await commitModel(d2.ops, 'the Reported status');
      }
      var st = tr('SELECT s.name AS sname FROM r_request r JOIN r_status s ON s.r_status_id = r.r_status_id WHERE r.r_request_id = ?', [q.r_request_id])[0] || {}; out.status = st.sname; out.ok = !out.refused; out.documentno_request = q.documentno;
      log('§PICK_APPLY request=' + q.r_request_id + ' movement=' + mv.documentno + ' picks=' + out.picks + ' updates=' + out.applied + ' dup=' + out.dup + ' completed=' + out.completed + ' docstatus=' + now.docstatus + ' status=' + out.status);
      return out;
    };

    // ══ CONSTRUCTION CHAIN, the warehouse half (bim-ootb prompts/NLP_GUIDED_CATEGORIES.md "CONSTRUCTION CHAIN", owner 2026-12-09: "From the model", "Use RM Malaysian ringgit and Rates JSON"; witness
    //    viewer/tests/witness_construction_chain.js W-CONSTRUCTION-CHAIN C1-C3) ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
    // 1 NEED: one storey's takeoff (qto_cache) through the SAME rate file that made the products (viewer/rates/cidb2024_my.json, `materials` keyed BY IFC CLASS: the file's own key, no hand table) = the Project's
    //   lines (C_ProjectLine: product CIDB-<IfcClass>, PlannedQty = the takeoff's qty in the file's unit). 2 STOCK: a Material Receipt of those quantities into the warehouse model's bins (one product per bin in
    //   the route's order; legacy refuses a locator of another warehouse on a receipt line, MInOutLine.java:658-667, so ONE receipt per warehouse), completed by the ERP's own Complete. 3 THE PICK SERVES THE
    //   PROJECT: a pick mission whose record is the Project (the ONE Pick Task Request links C_Project_ID, the JOB = REQUEST RULE's typed link); HQ applies the report as Issue to Project - ONE C_ProjectIssue per
    //   picked line (the bin's locator, the product, the picked qty) completed through MProjectIssue (erp/model_projectissue.js: storage out, M_Transaction W+, the project's balance += the cost).
    A.constructionNeed = function (takeoff, rates) {   // PURE: takeoff = [{ ifc_class, qty, uom }] of one storey; -> { need:[{ cls, value, qty, unit, rm, desc }], skipped:[class] }
      var M = (rates && rates.materials) || {}, need = [], skipped = [];
      (takeoff || []).forEach(function (t) { var m = M[t.ifc_class]; if (!m) { skipped.push(t.ifc_class); return; } need.push({ cls: t.ifc_class, value: 'CIDB-' + t.ifc_class, qty: Number(t.qty), unit: m.unit, rm: m.rate, desc: m.desc }); });
      return { need: need, skipped: skipped };
    };
    A.storeyTakeoff = function (storey, tpl, q) {   // the open model's own takeoff of one storey, priced with `tpl` (qto_cache.rate_template)
      return (q || A.dbQuery)('SELECT ifc_class, qty, uom FROM qto_cache WHERE storey = ? AND rate_template = ? ORDER BY ifc_class', [storey, tpl]).map(function (r) { return { ifc_class: r[0], qty: Number(r[1]), uom: r[2] }; });
    };
    // draftConstructionProject({ storey, takeoff, rates, model }) -> { ok, project:{ id, value }, lines } | { ok:false, error|refused }   ONE signed group: the Work Order project + one line per product
    A.draftConstructionProject = async function (o) {
      o = o || {}; var N = A.constructionNeed(o.takeoff, o.rates);
      if (!N.need.length) return { ok: false, error: 'the takeoff of ' + o.storey + ' has no class of the rate file' };
      var C = await pickCtx('PROJECT'); if (C.refused) return { ok: false, refused: C.refused };
      var missing = [], prod = {};
      N.need.forEach(function (n) { var r = tr('SELECT m_product_id AS id FROM m_product WHERE ad_client_id = ? AND value = ? AND isactive = \'Y\'', [C.env.client, n.value])[0]; if (r) prod[n.value] = r.id; else missing.push(n.value); });
      if (missing.length) { log('§CHAIN_PROJECT REFUSED products not Packed In: ' + missing.join(',')); return { ok: false, error: 'Pack In the CIDB products first (capex/tools/td_products_sql.js --rates viewer/rates/cidb2024_my.json): ' + missing.join(', ') }; }
      var cur = tr('SELECT s.c_currency_id AS c FROM c_acctschema s JOIN ad_clientinfo i ON i.c_acctschema1_id = s.c_acctschema_id WHERE i.ad_client_id = ?', [C.env.client])[0];   // the books' currency: an issue adds the schema's cost to the balance
      var ML = C.ML, trx = mlTrx(C), uu = crypto.randomUUID(), label = String(o.model || 'model') + ' ' + o.storey;
      var h = ML.save(trx, 'c_project', null, ML.newPO(trx, 'c_project', { c_project_uu: uu, value: ('BIM ' + label).slice(0, 40), name: 'BIM: ' + label, projectcategory: 'W', issummary: 'N', c_currency_id: cur ? cur.c : null, description: 'Takeoff of ' + label + ' x ' + ((o.rates && o.rates.meta && o.rates.meta.name) || 'the rate file') }));
      if (!h.ok) { log('§CHAIN_PROJECT REFUSED ' + h.error); return { ok: false, error: h.error }; }
      for (var i = 0; i < N.need.length; i++) {
        var n = N.need[i], r = ML.save(trx, 'c_projectline', null, ML.newPO(trx, 'c_projectline', { c_project_id: h.row.c_project_id, line: (i + 1) * 10, m_product_id: prod[n.value], plannedqty: n.qty, description: n.cls + ' (' + n.unit + ')' }));
        if (!r.ok) { log('§CHAIN_PROJECT line ' + n.value + ' REFUSED ' + r.error); return { ok: false, error: r.error }; }
      }
      var cr = await commitModel(trx.groupOps(), 'the construction project'), pj = tr('SELECT c_project_id AS id, value FROM c_project WHERE c_project_uu = ?', [uu])[0];
      log('§CHAIN_PROJECT project=' + (pj && pj.id) + ' value=' + JSON.stringify(pj && pj.value) + ' lines=' + N.need.length + ' skipped=[' + N.skipped.join(',') + '] gid=' + cr.gid + ' need=' + JSON.stringify(N.need.map(function (x) { return x.value + ':' + x.qty + ' ' + x.unit; })));
      return { ok: true, project: pj, lines: N.need.length, skipped: N.skipped };
    };
    // receiveConstruction(projectId, { vendor }) -> { ok, receipts:[{ id, documentno, warehouse, lines }], placed:[{ product, bin, qty }] }   needs the warehouse model open (its bins, in route order)
    A.receiveConstruction = async function (projectId, o) {
      o = o || {}; var C = await pickCtx('RECEIPT'); if (C.refused) return { ok: false, refused: C.refused };
      if (!window.WHRoute && A.shard) { try { await A.shard('warehouse', 'mission'); } catch (e) { /* said below */ } }
      if (!window.WHRoute || !A.dbQuery) return { ok: false, error: 'the warehouse model is not open' };
      var lines = tr('SELECT l.line, l.m_product_id, l.plannedqty, p.c_uom_id FROM c_projectline l JOIN m_product p ON p.m_product_id = l.m_product_id WHERE l.c_project_id = ? AND l.isactive = \'Y\' AND l.c_projectissue_id IS NULL ORDER BY l.line', [projectId]);
      var bins = walkTree().order.filter(function (id) { var el = A.dbQuery(ELSQL + 'WHERE m.guid = ?', [String(id)]).map(elObj)[0]; return el && positioned(el); });
      if (!lines.length) return { ok: false, error: 'project ' + projectId + ' has no lines to receive' };
      if (lines.length > bins.length) return { ok: false, error: lines.length + ' products for ' + bins.length + ' bins: one product per bin' };
      var vend = tr('SELECT b.c_bpartner_id AS id, (SELECT MIN(c_bpartner_location_id) FROM c_bpartner_location x WHERE x.c_bpartner_id = b.c_bpartner_id) AS loc FROM c_bpartner b WHERE b.ad_client_id = ? AND b.value = ? AND b.isvendor = \'Y\'', [C.env.client, o.vendor || 'SeedFarm'])[0];
      var dt = tr('SELECT c_doctype_id AS id FROM c_doctype WHERE ad_client_id = ? AND docbasetype = \'MMR\' AND issotrx = \'N\' AND isactive = \'Y\' ORDER BY isdefault DESC, c_doctype_id', [C.env.client])[0];
      if (!vend || !vend.loc || !dt) return { ok: false, error: 'no vendor / receipt document type' };
      var placed = lines.map(function (l, i) { return { line: l.line, product: l.m_product_id, uom: l.c_uom_id, qty: Number(l.plannedqty), bin: String(bins[i]), wh: (tr('SELECT m_warehouse_id AS w FROM m_locator WHERE m_locator_id = ?', [Number(bins[i])])[0] || {}).w }; });
      var whs = []; placed.forEach(function (x) { if (whs.indexOf(x.wh) < 0) whs.push(x.wh); });
      var out = { ok: true, receipts: [], placed: placed };
      for (var w = 0; w < whs.length; w++) {
        var ML = C.ML, trx = mlTrx(C), uu = crypto.randomUUID(), mine = placed.filter(function (x) { return x.wh === whs[w]; });
        var h = ML.save(trx, 'm_inout', null, ML.newPO(trx, 'm_inout', { m_inout_uu: uu, c_doctype_id: dt.id, movementtype: 'V+', issotrx: 'N', m_warehouse_id: whs[w], c_bpartner_id: vend.id, c_bpartner_location_id: vend.loc, c_project_id: projectId,
          movementdate: C.env.date.slice(0, 10), dateacct: C.env.date.slice(0, 10), description: 'Construction materials for project ' + projectId }));
        if (!h.ok) { log('§CHAIN_RECEIPT REFUSED ' + h.error); return { ok: false, error: h.error }; }
        for (var k = 0; k < mine.length; k++) {
          var x = mine[k], r = ML.save(trx, 'm_inoutline', null, ML.newPO(trx, 'm_inoutline', { m_inout_id: h.row.m_inout_id, line: (k + 1) * 10, m_product_id: x.product, c_uom_id: x.uom, m_locator_id: Number(x.bin), movementqty: x.qty, qtyentered: x.qty, c_project_id: projectId }));
          if (!r.ok) { log('§CHAIN_RECEIPT line REFUSED ' + r.error); return { ok: false, error: r.error }; }
        }
        var wf = ML.runWorkflow(trx, 'm_inout', h.row.m_inout_id, 'CO');
        if (!wf || wf.ok === false) { log('§CHAIN_RECEIPT complete REFUSED ' + JSON.stringify(wf && (wf.msg || wf.error))); return { ok: false, error: 'the receipt was not completed: ' + (wf && (wf.msg || wf.error)) }; }
        await commitModel(trx.groupOps(), 'the receipt');
        var io = tr('SELECT m_inout_id AS id, documentno, docstatus FROM m_inout WHERE m_inout_uu = ?', [uu])[0];
        out.receipts.push({ id: io && io.id, documentno: io && io.documentno, docstatus: io && io.docstatus, warehouse: whs[w], lines: mine.length });
      }
      log('§CHAIN_RECEIPT project=' + projectId + ' receipts=' + out.receipts.length + ' lines=' + placed.length + ' placed=' + JSON.stringify(placed.map(function (x) { return x.product + '@' + x.bin + ':' + x.qty; })));
      return out;
    };
    // prepareProjectPickMission(projectId, { products, qty }) -> the pick mission of the project's open need (PlannedQty - issued) at the bins that hold it; record = the Project (Request.C_Project_ID)
    A.prepareProjectPickMission = async function (projectId, o) {
      o = o || {}; var skipped = [];
      var fail = function (msg) { log('§PICK_PREPARE project=' + projectId + ' ERROR ' + msg); return { mission: null, skipped: skipped, error: msg }; };
      var C = await pickReady(fail, skipped); if (!C.type) return C;
      var pj = tr('SELECT * FROM c_project WHERE c_project_id = ?', [projectId])[0]; if (!pj) return fail('no project ' + projectId);
      var inModel = {}; walkTree().order.forEach(function (id) { inModel[String(id)] = 1; });
      var lines = [];
      tr('SELECT l.c_projectline_id, l.line, l.m_product_id, l.plannedqty FROM c_projectline l WHERE l.c_project_id = ? AND l.isactive = \'Y\' AND l.c_projectissue_id IS NULL ORDER BY l.line', [projectId]).forEach(function (l) {
        if (o.products && o.products.indexOf(Number(l.m_product_id)) < 0) return;
        var issued = Number((tr('SELECT COALESCE(SUM(movementqty), 0) AS q FROM c_projectissue WHERE c_project_id = ? AND m_product_id = ? AND docstatus = \'CO\'', [projectId, l.m_product_id])[0] || {}).q || 0), open = Number(l.plannedqty) - issued;
        var at = tr('SELECT m_locator_id AS loc, qtyonhand AS q FROM m_storageonhand WHERE m_product_id = ? AND qtyonhand > 0 ORDER BY m_locator_id', [l.m_product_id]).filter(function (s) { return inModel[String(s.loc)]; })[0];
        if (!(open > 0) || !at) { skipped.push({ line: l.c_projectline_id, why: !(open > 0) ? 'issued' : 'no stock in a bin of this model' }); return; }
        lines.push({ m_movementline_id: l.c_projectline_id, line: l.line, m_product_id: l.m_product_id, qty: Math.min(open, Number(at.q), o.qty != null ? Number(o.qty) : Infinity), m_locator_id: at.loc, m_locatorto_id: null });
      });
      if (!lines.length) return fail('project ' + pj.value + ' has nothing open to pick here');
      var existing = tr('SELECT r.* FROM r_request r JOIN r_status s ON s.r_status_id = r.r_status_id WHERE r.c_project_id = ? AND r.r_requesttype_id = ? AND r.isactive = \'Y\' AND COALESCE(r.ad_table_id, 0) = 0 AND s.isclosed <> \'Y\' AND s.r_status_id <> ? ORDER BY r.r_request_id', [projectId, C.type.id, C.ST.reported ? C.ST.reported.r_status_id : -1])[0];
      var res = await buildPickMission(C, { tag: 'project=' + projectId, id: 'M-PICK-PRJ-' + (pj.c_project_uu || pj.c_project_id) + (existing ? '' : '-' + Date.now().toString(36)), documentno: pj.value, what: 'project', lines: lines, existing: existing,
        missionFields: { c_project_id: Number(projectId) }, link: { c_project_id: Number(projectId) } }, o, skipped, fail);
      if (res.mission) res.project = { id: Number(projectId), value: pj.value };
      return res;
    };
    // the pick report of a PROJECT mission: ONE Update per pick (as the movement's), then Issue to Project - ONE C_ProjectIssue per picked line, completed through MProjectIssue; the Request to Reported
    // ONE Update per pick (Result = textOf(pick)); the Update's UU is the report's own key = the de-duplication (a second "Get from team" adds nothing). -> the picks not seen before [{ p, text, upUU }]
    async function pickUpdates(rep, q, o, out, textOf) {
      var texts = [], todo = [];
      for (var j = 0; j < rep.picks.length; j++) {
        var p = rep.picks[j], text = textOf(p), upUU = await reportUU(o.kid || '', { mission: rep.mission, task: p.task, at: rep.at });
        texts.push(text);
        if (tr('SELECT 1 AS x FROM r_requestupdate WHERE r_requestupdate_uu = ?', [upUU]).length) { out.dup++; log('§REPORT_DUP request=' + q.r_request_id + ' task=' + p.task); continue; }
        todo.push({ p: p, text: text, upUU: upUU });
      }
      for (var k = 0; k < todo.length; k++) {
        var d = opsFor(q.r_request_id, { result: todo[k].text }, { update_uu: todo[k].upUU });
        if (!d.ok) throw new Error('request ' + q.r_request_id + ': ' + d.error);
        await commitModel(d.ops, 'the pick Update'); out.applied++;
      }
      out.results = texts;
      return todo;
    }
    async function applyProjectPicks(rep, o, C, q, out, refuse) {
      var pj = tr('SELECT * FROM c_project WHERE c_project_id = ?', [q.c_project_id])[0]; if (!pj) return refuse('the project of Request ' + q.documentno + ' is gone');
      var byLine = {}; tr('SELECT * FROM c_projectline WHERE c_project_id = ?', [pj.c_project_id]).forEach(function (l) { byLine[l.c_projectline_id] = l; });
      for (var i = 0; i < rep.picks.length; i++) { var pk = rep.picks[i];
        if (!pk || typeof pk.task !== 'string' || !byLine[pk.line] || !(Number(pk.qty) >= 0) || Number(pk.qty) > Number(byLine[pk.line].plannedqty) || pk.bin == null) return refuse('pick ' + i + ' is not a line of project ' + pj.value + ' or its quantity is more than planned'); }   // never over-pick
      out.picks = rep.picks.length; out.project = pj.c_project_id; out.documentno = pj.value;
      var todo = await pickUpdates(rep, q, o, out, function (p) {
        var l = byLine[p.line], pn = (tr('SELECT name FROM m_product WHERE m_product_id = ?', [l.m_product_id])[0] || {}).name || ('#' + l.m_product_id), bn = (tr('SELECT value FROM m_locator WHERE m_locator_id = ?', [Number(p.bin)])[0] || {}).value || String(p.bin);
        return Number(p.qty) + ' ' + pn + ' picked at ' + bn + ' for ' + pj.value;
      });
      todo.forEach(function (t) { t.l = byLine[t.p.line]; });
      var ML = C.ML, trx = mlTrx(C), issued = 0, bad = null;
      todo.forEach(function (t) {   // Issue to Project, the plain issue (org.compiere.process.ProjectIssue.issueInventory :320-348 -> MProjectIssue saved + DocAction CO; erp/processes/ProjectIssue.js newIssue)
        if (bad || !(Number(t.p.qty) > 0)) return;
        var r = ML.save(trx, 'c_projectissue', null, ML.newPO(trx, 'c_projectissue', { c_project_id: pj.c_project_id, m_locator_id: Number(t.p.bin), m_product_id: t.l.m_product_id, movementqty: Number(t.p.qty), movementdate: C.env.date.slice(0, 10), description: t.text }));
        if (!r.ok) { bad = r.error; return; }
        var wf = ML.runWorkflow(trx, 'c_projectissue', r.row.c_projectissue_id, 'CO'); if (!wf || wf.ok === false) { bad = (wf && (wf.msg || wf.error)) || 'not completed'; return; }
        issued++;
      });
      if (bad) { out.complete_refused = bad; log('§PICK_APPLY request=' + q.r_request_id + ' project=' + pj.value + ' issue=REFUSED ' + JSON.stringify(bad)); }
      else if (issued) { var cr = await commitModel(trx.groupOps(), 'the Issue to Project'); out.completed = true; out.issued = issued; out.gid = cr.gid; }
      var open = (tr('SELECT isclosed FROM r_status WHERE r_status_id = ?', [q.r_status_id])[0] || {}).isclosed !== 'Y';
      if (out.completed && open && C.ST.reported && Number(q.r_status_id) !== Number(C.ST.reported.r_status_id)) { var d2 = opsFor(q.r_request_id, { r_status_id: C.ST.reported.r_status_id }); if (!d2.ok) throw new Error('request ' + q.r_request_id + ': ' + d2.error); await commitModel(d2.ops, 'the Reported status'); }
      var st = tr('SELECT s.name AS sname FROM r_request r JOIN r_status s ON s.r_status_id = r.r_status_id WHERE r.r_request_id = ?', [q.r_request_id])[0] || {}; out.status = st.sname; out.ok = !out.refused; out.documentno_request = q.documentno;
      log('§PICK_APPLY request=' + q.r_request_id + ' project=' + pj.value + ' picks=' + out.picks + ' updates=' + out.applied + ' dup=' + out.dup + ' issued=' + (out.issued || 0) + ' status=' + out.status);
      return out;
    }

    // ══ CONSTRUCTION CHAIN C4 / C5 (prompts/NLP_GUIDED_CATEGORIES.md "Item 6"; witness viewer/tests/witness_construction_chain.js C4 / C5) ═══════════════════════════════════════════════════════════════
    // projectFigures(projectId) -> { as_of, lines:[{ id, name, uom, cls?, planned, issued }] } — the ONE owner of a project's material figures: planned = SUM(C_ProjectLine.PlannedQty) per product, issued = SUM of
    //   the COMPLETED C_ProjectIssue rows per product (the records, never the plan), cls = the IfcClass of a rate-file product (Value CIDB-<IfcClass>: the file's own key). Ordered by name (the form's list order).
    A.projectFigures = async function (projectId) {
      await kernelDb(); await ledger();
      var lines = tr("SELECT p.m_product_uu AS uu, p.m_product_id AS id, p.value AS value, p.name AS name, u.uomsymbol AS sym, u.name AS uname, SUM(l.plannedqty) AS planned FROM c_projectline l JOIN m_product p ON p.m_product_id = l.m_product_id LEFT JOIN c_uom u ON u.c_uom_id = p.c_uom_id " +
        "WHERE l.c_project_id = ? AND l.isactive = 'Y' AND l.m_product_id IS NOT NULL GROUP BY p.m_product_id ORDER BY p.name, p.m_product_id", [projectId]).map(function (x) {
        var iss = Number((tr("SELECT COALESCE(SUM(movementqty), 0) AS q FROM c_projectissue WHERE c_project_id = ? AND m_product_id = ? AND docstatus = 'CO' AND isactive = 'Y'", [projectId, x.id])[0] || {}).q || 0);
        var o = { id: x.uu || ('P' + x.id), name: x.name, uom: x.sym || x.uname || '', planned: Number(x.planned || 0), issued: iss }, m = /^CIDB-(Ifc\w+)$/.exec(String(x.value || ''));
        if (m) o.cls = m[1]; return o; });
      var d = new Date(), asOf = d.getFullYear() + '-' + _two(d.getMonth() + 1) + '-' + _two(d.getDate());
      log('§PROJECT_FIGURES project=' + projectId + ' lines=' + lines.length + ' with_class=' + lines.filter(function (l) { return l.cls; }).length + ' issued_any=' + lines.filter(function (l) { return l.issued > 0; }).length + ' as_of=' + asOf);
      return { as_of: asOf, lines: lines };
    };
    // applyMissingPart(report, { kid }) -> { ok, request, created, pick:<mission id|'deferred'|null>, qty, dup } | { refused }   report = { v:1, kind:'missing-part', mission, ref, guid, element, project, product,
    //   name, uom, planned, issued, as_of, pick:boolean, at }. ONE Site Task Request per ref (Reported; C_Project_ID + M_Product_ID; its UU from the report key, so a second Get finds it), ONE Update naming the
    //   element GUID + the phone's figures. pick:true -> the project's pick of that product (prepareProjectPickMission: qty = the records' planned - issued) + ONE Update "Pick requested: …".
    A.applyMissingPart = async function (rep, o) {
      o = o || {}; var out = { ok: false, request: null, created: false, pick: null, qty: null, dup: 0 };
      function refuse(why) { out.refused = why; log('§MISSING_PART_REFUSED ref=' + (rep && rep.ref) + ' why=' + why); return out; }
      if (!rep || rep.kind !== 'missing-part' || typeof rep.ref !== 'string' || !GUID_LINE.test(String(rep.guid || ''))) return refuse('not a missing-part report');
      var db = await kernelDb(); await ledger(); var G = await _RL.guard(); if (!G.ok) return refuse(G.why);
      var ST = await siteTask(db), pj = tr('SELECT c_project_id AS id, value FROM c_project WHERE value = ? OR c_project_id = ? ORDER BY c_project_id', [String(rep.project), Number(rep.project) || -1])[0];
      if (!pj) return refuse('no project ' + rep.project);
      var pr = tr('SELECT m_product_id AS id FROM m_product WHERE m_product_uu = ?', [String(rep.product)])[0], pm = /^P(\d+)$/.exec(String(rep.product)), pid = pr ? pr.id : (pm ? Number(pm[1]) : null); if (pid == null) return refuse('no product ' + rep.product);   // base + signed tip (a Packed-In product may live in the tip)
      var type = tr('SELECT r_requesttype_id AS id FROM r_requesttype WHERE r_statuscategory_id = ? AND isactive = \'Y\' ORDER BY r_requesttype_id', [ST.cat])[0];   // Site Task: the clash-open Request's type (clash_open_request.js)
      if (!type || !ST.reported) return refuse('the Site Task type / Reported status is not in the store');
      var reqUU = await reportUU(o.kid || '', { mission: rep.mission, task: 'missing-request:' + rep.guid, at: rep.ref });   // the Request's own key: a second Get finds it
      var q = tr('SELECT * FROM r_request WHERE r_request_uu = ?', [reqUU])[0];
      if (!q) {
        var C = await pickCtx('MISSING'); if (C.refused) return refuse(C.refused);
        var ML = C.ML, trx = mlTrx(C), r = ML.save(trx, 'r_request', null, ML.newPO(trx, 'r_request', { r_requesttype_id: type.id, r_request_uu: reqUU, r_status_id: ST.reported.r_status_id, c_project_id: pj.id, m_product_id: pid,
          summary: ('Missing part: ' + rep.name + ' at ' + (rep.element || rep.guid)).slice(0, 255), confidentialtype: 'C', confidentialtypeentry: 'C', priority: '5', priorityuser: '5', duetype: '7', isescalated: 'N', isselfservice: 'N', isinvoiced: 'N', processed: 'N', salesrep_id: C.env.user }));
        if (!r.ok) return refuse('the Request was refused: ' + r.error);
        await commitModel(trx.groupOps(), 'the missing-part Request'); out.created = true;
        q = tr('SELECT * FROM r_request WHERE r_request_uu = ?', [reqUU])[0];
      }
      async function update(task, text) {
        var u = await reportUU(o.kid || '', { mission: rep.mission, task: task, at: rep.ref });
        if (tr('SELECT 1 AS x FROM r_requestupdate WHERE r_requestupdate_uu = ?', [u]).length) { out.dup++; return false; }
        var d = opsFor(q.r_request_id, { result: text }, { update_uu: u }); if (!d.ok) throw new Error('request ' + q.r_request_id + ': ' + d.error);
        await commitModel(d.ops, 'the missing-part Update'); return true;
      }
      await update('missing:' + rep.guid, rep.guid + '\nMissing part: ' + rep.name + '. Planned ' + Number(rep.planned) + ' ' + (rep.uom || '') + ', issued ' + Number(rep.issued) + ' (phone, as of ' + (rep.as_of || '?') + ').');
      if (rep.pick === true) {
        var pk = null, bins = false; try { bins = !!(window.WHRoute && A.dbQuery && A.dbQuery('SELECT COUNT(*) FROM m_bom_line')[0][0] > 0); } catch (e) { bins = false; }
        if (bins) pk = await A.prepareProjectPickMission(pj.id, { products: [Number(pid)] });
        if (pk && pk.mission) { var t0 = pk.mission.tasks[0]; out.pick = pk.mission.mission.id; out.qty = t0 ? t0.pick.qty : null; out.mission = pk.mission; await update('missing-pick:' + rep.guid, 'Pick requested: ' + out.pick + ', ' + out.qty + ' ' + (rep.uom || '') + '.'); }
        else { out.pick = 'deferred'; out.why = pk ? pk.error : 'the open model has no bins'; await update('missing-pick:' + rep.guid, 'Pick requested; prepare it with the warehouse model open.'); }
      }
      out.ok = true; out.request = q.r_request_id; out.documentno = q.documentno; out.project = pj.value;
      log('§MISSING_PART ref=' + rep.ref + ' request=' + q.r_request_id + ' ' + (out.created ? 'created' : 'found') + ' project=' + pj.value + ' product=' + pid + ' pick=' + (out.pick || 'none') + ' qty=' + (out.qty == null ? '' : out.qty) + ' dup=' + out.dup + (out.why ? ' why=' + JSON.stringify(out.why) : ''));
      return out;
    };

    // the pick lens's control at HQ (the pill of viewer/wh_walk.js): prepare, download the file, offer it to the site
    A.preparePickMissionUi = async function () {
      var say = function (t) { if (A.status) A.status.textContent = t; };
      var res = await A.preparePickMission({ radius_m: null });
      if (res.error || !res.mission) { say(tl('pick_prep_err', { why: res.error || '?' }, 'Pick mission not made: {why}')); return res; }
      say(tl('pick_prep_done', { n: res.tasks, doc: res.movement.documentno }, 'Pick mission: {n} stop(s) for Inventory Move {doc}.'));
      offerFile(res.mission, 'mission_pick_' + String(res.movement.documentno).replace(/[^A-Za-z0-9_-]+/g, '_') + '_' + res.tasks + '.json');
      log('§PICK_PREPARE_UI movement=' + res.movement.documentno + ' tasks=' + res.tasks + ' created=' + res.created + ' drafted=' + res.drafted);
      return res;
    };

    function offerFile(file, name, id) {   // a mission file as a download (the control's own click)
      var a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' }));
      a.href = url; a.download = name; a.id = id || 'find-mission-download'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }

    // the Find panel's control: prepare the pushed project of this model, offer the file, show the counts
    A.prepareMissionUi = async function () {
      var out = document.getElementById('find-mission-result'), say = function (t) { if (A.status) A.status.textContent = t; if (out) { out.style.display = ''; out.textContent = t; } };
      // WO-34: the office's "Arrival distance (m)" field. Empty = no distance (cards open by "I'm here" / the code); else a number > 0, else ONE line and nothing is prepared. The last value used is kept in this browser (localStorage, like the Find panel's other preferences).
      var fld = document.getElementById('find-mission-radius'), raw = fld ? fld.value : '', rad = A.missionRadius(raw);
      if (!rad.ok) { say(rad.why); log('§MISSION_PREPARE_UI radius_m=REFUSED ' + JSON.stringify(String(raw))); return null; }
      try { if (rad.value == null) localStorage.removeItem('findMissionRadius'); else localStorage.setItem('findMissionRadius', String(rad.value)); } catch (e0) { /* no storage: the field is just not remembered */ }
      say('Preparing the site mission…');
      var db = await kernelDb(), p = rows(db, 'SELECT c_project_id AS id FROM c_project WHERE value = ?', [A.activeBuilding])[0];
      if (!p) { say('No Project Order for this model yet — push one with › ERP first.'); log('§MISSION_PREPARE_UI building="' + A.activeBuilding + '" project=none'); return null; }
      var res = await A.prepareMission(p.id, { radius_m: rad.value });
      var head = res.error ? 'Site mission not made: ' + res.error : 'Site mission: ' + res.prepared.length + ' request(s) prepared, ' + res.skipped.length + ' skipped, ' + (res.missions || []).reduce(function (n, m) { return n + m.mission.tasks.length; }, 0) + ' task(s)' + (res.missions && res.missions.length > 1 ? ' in ' + res.missions.length + ' missions (one per role)' : '');
      var detail = res.skipped.map(function (s) { return '• ' + (s.documentno || s.request) + ' — ' + s.why; }).join('\n');
      say(head + (detail ? '\n' + detail : ''));
      if (out) out.style.whiteSpace = 'pre-line';
      var made = (res.missions || []).filter(function (m) { return m.mission.tasks.length; });
      if (made.length && !res.invalid) {
        made.forEach(function (m, i) {   // one file per role (WO-26); a batch with one role is one file named as before
          var name = 'mission_' + String(res.documentno).replace(/[^A-Za-z0-9_-]+/g, '_') + (made.length > 1 ? '_' + String(m.role || 'norole').replace(/[^A-Za-z0-9_-]+/g, '_') : '') + '_' + m.mission.tasks.length + '.json';
          offerFile(m.mission, name, 'find-mission-download' + (i ? '-' + i : ''));
          log('§MISSION_PREPARE_DOWNLOAD file=' + name + ' tasks=' + m.mission.tasks.length);
        });
        // WO-26: "Send to site" sits under the result, after a successful prepare
        if (out) {
          var old = document.getElementById('find-mission-send-row'); if (old) old.remove();
          var row = document.createElement('div'); row.id = 'find-mission-send-row'; row.style.cssText = 'margin-top:6px';
          var btn = document.createElement('button'); btn.id = 'find-mission-send'; btn.className = 'find-nav-inline'; btn.style.cssText = 'font-size:12px;white-space:nowrap';
          btn.textContent = 'Send to site' + (made.length > 1 ? ' (' + made.length + ' missions)' : '');
          var note = document.createElement('span'); note.id = 'find-mission-send-note'; note.style.cssText = 'margin-left:8px';
          btn.onclick = function () { btn.disabled = true; A.sendMissions(made).then(function () { btn.disabled = false; }, function (e) { btn.disabled = false; note.textContent = 'Not sent: ' + e.message; }); };
          row.appendChild(btn); row.appendChild(note); out.appendChild(row);
        }
      }
      return res;
    };
    log('§MISSION_PROCESSOR_READY');
  }

  if (root) root.setupMissionProcessor = setupMissionProcessor;
})(typeof window !== 'undefined' ? window : null);
