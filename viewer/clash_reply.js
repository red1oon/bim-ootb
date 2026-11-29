// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/MOBILE_PERF.md WO-44 "Reply on the clash view". Witness: viewer/tests/witness_clash_reply.js (W-CLASH-REPLY).
// ISSUE: a worker who opened a shared clash link could look at the clash and be told where it is (Go there) but could answer only by starting a new snag share. Now the clash view has a Reply: a note, a
//        photo or a voice note, written as an UPDATE on the Request thread the link names, INTO THE ERP LEDGER ON THIS DEVICE (A.requestLedger(), viewer/request_ledger.js).
// READ THE LOG after every run: §CLASH_REPLY request=<uu first 8> thread=<found> note_chars= photo=<bytes|none> voice=<bytes|none> update=1 team=<drop-sent|drop-failed:why|no-team|no-files>
//        §CLASH_REPLY_REFUSED why=   §CLASH_REPLY_FILES store=<ok|refused:why> files=
//
// ONE PURE FUNCTION  buildReplyOps(ctx) -> { ok, why, msg?, thread, requestId, update_uu, text, lines, ops }   (no DOM, no ledger of its own; the ledger's op maker is handed in as ctx.makeOps)
//   ctx = { reqUU, login, localRequest:{id}|null, note, files:[{name,type,bytes_len,sha256}], clash:{pair,storey}|null, updateUU, makeOps(requestId, changes, {update_uu}) -> {ok, ops} }
//   - no ERP login on this device            -> { ok:false, why:'no-login' }   nothing is built (the caller shows the ledger's own one-line message)
//   - the Request is found here (r_request_uu = reqUU) -> ONE Update on it: the note is the Update's text (legacy R_Request.Result -> R_RequestUpdate, RequestEventHandler.java:186-192, written by the one
//     owner of Request history erp/request_changed.js through ctx.makeOps = RL.ops), STARTED by one line naming the clash `clash: <pair text> · <storey>` (WO-46: one thread serves several clashes; the pair text is
//     the share text's `<discipline A> vs <discipline B>`, viewer/share.js quickShare; no clash in ctx -> no line), followed by one line per file: `photo: <name> (<bytes> B, sha256 <first 12>)` (voice: / file: by the file's type).
//     File BYTES are never in an op (a photo in an op would sit on every paired device): they are kept on this device as the Request's attachment (erp/ad_attachment.js, the store the ERP window uses, title 'fs').
//   - the Request is NOT found here          -> { ok:false, why:'thread-absent', msg: NOT_HERE }. NOT BUILT, on purpose (WO-44 stop condition 1): the order asked to create the Request here under the SAME
//     UU so the office's row would merge with it, but nothing merges two creates of one Request: a CREATE's record identity is its op_uuid (common/comm/comm_envelope.js:118, team_sync.js:243 createRowOf),
//     the comm layer keeps every placed CREATE (comm_store.js:173 createOf is a lookup, not a merge), and team_sync.js project() emits one kernel row per placed CREATE (:473, :490-492). Two devices
//     creating "the same" Request would give TWO rows. So the reply waits until the office's row is on this device.
//   - nothing to send (no note, no file) / no Request in the link -> { ok:false, why:'empty' | 'no-request' }
//
// THE SHEET (browser only): A.openClashReply() — ONE panel of the sheet manager (A.createPanel; on a phone a bottom sheet): a note field, Photo (the Site Camera's own capture, A.takeSitePhoto in
//   viewer/sitecam.js), Voice (MediaRecorder; hidden where the browser has none), Send. Loaded on demand (APP.lazy('reply')); nothing at boot.
// THE SEND:  A.requestLedger().guard() first (no ERP login -> nothing written, the ledger's own line shown) -> find the thread by r_request_uu -> buildReplyOps -> RL.commit -> the files kept as the
//   Request's attachment -> when the device is in a team, the files go out as ONE sealed team drop through the Send-to-HQ outbox (viewer/issues.js, label `request:<reqUU>`); not in a team -> not sent.
// WHAT IT SAYS AFTER SEND: only what is true. The Update is in THIS device's ledger. Whether the office receives that ledger row is the ERP team sync's job and, today, a row committed from the viewer
//   is never handed to it (erp/team_sync.js:354 onCommit is fed only by the ERP page's own commits; viewer/request_ledger.js:36 hooks:{}). So the sheet does NOT say "it reaches the office".
(function (root) {
  'use strict';

  var DEFAULT_MSG = {
    ui_reply: 'Reply',
    ui_reply_note: 'Your answer…',
    ui_reply_photo: 'Photo',
    ui_reply_usephoto: 'Use photo',
    ui_reply_voice: 'Voice',
    ui_reply_stop: 'Stop',
    ui_reply_send: 'Send',
    ui_reply_nothing: 'Write a note, or add a photo or a voice note, first.',
    ui_reply_notfound: 'This Request has not reached this device yet. Open the ERP and sync, then reply.',
    ui_reply_saved: 'Saved to the Request on this device.',
    ui_reply_files_sent: 'The photo and voice files were sent to the team.',
    ui_reply_files_queued: 'The photo and voice files go to the team when this phone can reach it.',
    ui_reply_err: 'Not saved: {why}'
  };
  var NOT_HERE = DEFAULT_MSG.ui_reply_notfound;
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function _s(v) { return v == null ? '' : String(v).trim(); }
  function _hex(buf) { var d = new Uint8Array(buf), s = ''; for (var i = 0; i < d.length; i++) s += (d[i] < 16 ? '0' : '') + d[i].toString(16); return s; }
  function fill(t, kv) { return String(t).replace(/\{(\w+)\}/g, function (all, k) { return kv && kv[k] != null ? kv[k] : all; }); }

  // what kind of file a line calls it: by the file's type (photo / voice), else 'file'
  function kindOf(f) { var t = _s(f && f.type).toLowerCase(); return /^image\//.test(t) ? 'photo' : /^audio\//.test(t) ? 'voice' : 'file'; }
  // `photo: <name> (<bytes> B, sha256 <first 12>)`
  function fileLine(f) { return kindOf(f) + ': ' + _s(f.name) + ' (' + Number(f.bytes_len) + ' B, sha256 ' + _s(f.sha256).slice(0, 12) + ')'; }
  // length and SHA-256 of the bytes as they are kept (crypto.subtle: the browser, and node >= 19)
  async function fileMeta(name, type, bytes) {
    var h = await root.crypto.subtle.digest('SHA-256', bytes);
    return { name: _s(name), type: _s(type), bytes_len: bytes.length, sha256: _hex(h) };
  }

  // `clash: <pair text> · <storey>`; '' when the Reply was not made on a clash view (the line is never invented)
  function clashLine(c) { var pair = _s(c && c.pair); return pair ? 'clash: ' + pair + (_s(c.storey) ? ' \u00B7 ' + _s(c.storey) : '') : ''; }

  function buildReplyOps(ctx) {
    ctx = ctx || {};
    if (!ctx.login) return { ok: false, why: 'no-login', ops: [] };
    var reqUU = _s(ctx.reqUU);
    if (!UUID.test(reqUU)) return { ok: false, why: 'no-request', ops: [] };
    var note = _s(ctx.note), files = Array.isArray(ctx.files) ? ctx.files : [], lines = files.map(fileLine);
    if (!note && !lines.length) return { ok: false, why: 'empty', ops: [] };
    if (!ctx.localRequest || ctx.localRequest.id == null) return { ok: false, why: 'thread-absent', msg: NOT_HERE, ops: [] };
    var text = [clashLine(ctx.clash), note].concat(lines).filter(Boolean).join('\n');
    var mk = ctx.makeOps(ctx.localRequest.id, { result: text }, { update_uu: ctx.updateUU });
    if (!mk || !mk.ok) return { ok: false, why: 'ops: ' + ((mk && mk.error) || 'no result'), ops: [] };
    return { ok: true, thread: 'found', requestId: ctx.localRequest.id, update_uu: ctx.updateUU, text: text, lines: lines, ops: mk.ops };
  }

  var API = { buildReplyOps: buildReplyOps, clashLine: clashLine, fileMeta: fileMeta, fileLine: fileLine, kindOf: kindOf, NOT_HERE: NOT_HERE, DEFAULT_MSG: DEFAULT_MSG };

  // ───────────────────────────────── the viewer side (a browser only; the pure part above never reads the page) ───────────────────────
  function setupClashReply(A) {
    if (A.openClashReply) return;
    var ID = 'clash-reply-panel';
    var S = { note: '', files: [] };   // the draft: kept while the camera is open; emptied by a successful Send
    var rec = null;                    // the running voice recording: { mr, stream, chunks }
    function _msg(k) { return (typeof _TRL !== 'undefined' && _TRL[k]) || DEFAULT_MSG[k] || k; }
    function _uuid() { return (root.crypto && root.crypto.randomUUID) ? root.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
    function _stamp() { return new Date().toISOString().replace(/[-:]/g, '').replace(/\..*$/, ''); }
    function _el(id) { var p = document.getElementById(ID); return p ? p.querySelector('#' + id) : null; }
    function _say(t) { var e = _el('clash-reply-status'); if (e) e.textContent = t; }

    function _renderFiles() {
      var e = _el('clash-reply-files'); if (!e) return;
      e.textContent = S.files.map(function (f) { return fileLine(f.meta); }).join('\n');
    }
    async function _addFile(blob, name) {
      var bytes = new Uint8Array(await blob.arrayBuffer());
      S.files.push({ name: name, type: blob.type || '', bytes: bytes, meta: await fileMeta(name, blob.type || '', bytes) });
      _renderFiles();
    }

    A.addClashReplyFile = _addFile;   // what Photo and Voice call when a capture is done (the witness calls it with known bytes: a headless browser has no camera)

    // ── Photo: the Site Camera's own capture; the panel steps aside while the camera is open (the camera is full-screen) ──
    function _photo() {
      var p = document.getElementById(ID); S.note = (_el('clash-reply-note') || {}).value || S.note;
      if (p) p.style.display = 'none';
      var back = function () { return A.openClashReply(); };
      A.takeSitePhoto(function (blob) { _addFile(blob, 'reply_photo_' + _stamp() + '.jpg').then(back, back); }, back, _msg('ui_reply_usephoto'));
    }
    // ── Voice: MediaRecorder; the file is added when the recording stops ──
    var HAS_VOICE = typeof root.MediaRecorder === 'function' && !!(root.navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    async function _voice() {
      var b = _el('clash-reply-voice');
      if (rec) { rec.mr.stop(); return; }
      try {
        var stream = await navigator.mediaDevices.getUserMedia({ audio: true }), mr = new root.MediaRecorder(stream), chunks = [];
        rec = { mr: mr, stream: stream, chunks: chunks };
        mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); }); rec = null;
          var type = mr.mimeType || 'audio/webm', ext = /mp4|aac/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm', blob = new Blob(chunks, { type: type });
          if (b) b.textContent = '\u{1F3A4} ' + _msg('ui_reply_voice');
          if (blob.size) _addFile(blob, 'reply_voice_' + _stamp() + '.' + ext).catch(function (e) { _say(fill(_msg('ui_reply_err'), { why: e && e.message })); });
        };
        mr.start();
        if (b) b.textContent = '⏹ ' + _msg('ui_reply_stop');
      } catch (e) { rec = null; _say(fill(_msg('ui_reply_err'), { why: e && e.message })); }
    }

    // ── the files kept as the Request's attachment (erp/ad_attachment.js: the ERP window's own store; bytes in the browser file store, only an index row in the ledger) ──
    async function _keepFiles(RL, who, th, files) {
      var AT = root.AdAttachment; if (!AT) return { ok: false, reason: 'the attachment module is not loaded' };
      var tid = (RL.rows("SELECT ad_table_id AS id FROM ad_table WHERE lower(tablename) = 'r_request'", [])[0] || {}).id;
      if (tid == null) return { ok: false, reason: 'R_Request is not in this ERP dictionary' };
      var host = { rows: function (sql) { return RL.rows(sql, []); }, msg: function (v, en) { return en; }, std: { actor: who.actor, clientId: who.clientId, orgId: who.orgId },
        commit: function (ops) { return RL.commit(ops).then(function (r) { return !!(r && r.committed); }); } };
      var ctx = { tableId: tid, tableName: 'R_Request', recordId: Number(th.id), recordUU: th.uu };
      var row = AT.lookup(host, ctx), st = await AT.load(row), entries = st.entries;
      files.forEach(function (f) { AT.addEntry(entries, f.name, f.bytes); });
      return AT.save(host, ctx, row, entries, st.text, { store: true });
    }
    // ── one sealed team drop through the Send-to-HQ outbox (viewer/issues.js): only when this device is in a team ──
    async function _drop(reqUU, updateUU, files) {
      if (!files.length) return 'no-files';
      if (!A._hq || !A._hq.team || !(await A._hq.team())) return 'no-team';
      var meta = { v: 1, kind: 'request-reply', request: reqUU, update: updateUU, files: files.map(function (f) { return f.meta; }) };
      var list = [new File([JSON.stringify(meta)], 'reply.json', { type: 'application/json' })].concat(files.map(function (f) { return new File([f.bytes], f.name, { type: f.type }); }));
      var qid = await A._hq.outbox('put', { label: 'request:' + reqUU, files: list }), fr = await A.flushHqOutbox();
      return fr && fr.sent && fr.sent.indexOf(qid) >= 0 ? 'drop-sent' : 'drop-failed:' + ((fr && fr.reason) || 'queued');
    }

    var _sending = false;
    A.sendClashReply = async function () {
      if (_sending) return { ok: false, why: 'busy' };
      _sending = true;
      try {
        var note = (_el('clash-reply-note') || {}).value; if (note == null) note = S.note; S.note = note;
        var reqUU = A._clashReq, files = S.files.slice();
        await A.lazy('missionproc');   // the ledger chain (erp/ledger_core.js, request_changed.js, ...) and A.requestLedger
        var RL = await A.requestLedger(), g = await RL.guard();
        if (!g.ok) { console.log('§CLASH_REPLY_REFUSED why=' + g.why); _say(g.why); return { ok: false, why: 'guard', msg: g.why }; }
        var th = reqUU ? (RL.rows('SELECT r_request_id AS id, r_request_uu AS uu, ad_client_id, ad_org_id FROM r_request WHERE r_request_uu = ?', [reqUU])[0] || null) : null;
        if (th) { var g2 = await RL.guard({ ad_org_id: th.ad_org_id, ad_client_id: th.ad_client_id }); if (!g2.ok) { console.log('§CLASH_REPLY_REFUSED why=' + g2.why); _say(g2.why); return { ok: false, why: 'guard', msg: g2.why }; } }
        var cc = (A._currentClashes || [])[A._currentClashViewIdx || 0], cst = cc && A.db ? A.dbQuery('SELECT storey FROM elements_meta WHERE guid = ?', [cc[0]]) : [];   // the clash on view: its pair and storey, as the share text reads them (viewer/share.js quickShare)
        var plan = buildReplyOps({ reqUU: reqUU, login: g.who, localRequest: th, note: note, clash: cc ? { pair: (cc[4] || '?') + ' vs ' + (cc[5] || '?'), storey: cst.length ? cst[0][0] : '' } : null, files: files.map(function (f) { return f.meta; }), updateUU: _uuid(), makeOps: RL.ops });
        if (!plan.ok) {
          var say = plan.why === 'empty' ? _msg('ui_reply_nothing') : plan.why === 'thread-absent' ? _msg('ui_reply_notfound') : fill(_msg('ui_reply_err'), { why: plan.why });
          console.log('§CLASH_REPLY_REFUSED why=' + plan.why + ' request=' + (reqUU ? reqUU.slice(0, 8) : 'none')); _say(say); return { ok: false, why: plan.why, msg: say };
        }
        var cr = await RL.commit(plan.ops);
        if (!cr || !cr.committed) { var why = 'the ledger refused the write' + (cr && cr.reason ? ' (' + cr.reason + ')' : ''); console.log('§CLASH_REPLY_REFUSED why=' + why); _say(fill(_msg('ui_reply_err'), { why: why })); return { ok: false, why: 'commit' }; }
        var lines = [_msg('ui_reply_saved')], team = 'no-files', kept = 'none';
        if (files.length) {
          var ar; try { ar = await _keepFiles(RL, g.who, th, files); } catch (e) { ar = { ok: false, reason: e && e.message }; }
          kept = ar && ar.ok ? 'ok' : 'refused:' + (ar && ar.reason);
          console.log('§CLASH_REPLY_FILES store=' + kept + ' files=' + files.length + ' bytes=' + files.reduce(function (n, f) { return n + f.bytes.length; }, 0));
          if (!(ar && ar.ok)) lines.push(fill(_msg('ui_reply_err'), { why: (ar && ar.reason) || 'the files were not kept' }));
          try { team = await _drop(reqUU, plan.update_uu, files); } catch (e) { team = 'drop-failed:' + (e && e.message); }
          if (team === 'drop-sent') lines.push(_msg('ui_reply_files_sent')); else if (/^drop-failed/.test(team)) lines.push(_msg('ui_reply_files_queued'));
        }
        var sum = function (k) { var n = 0; files.forEach(function (f) { if (kindOf(f.meta) === k) n += f.bytes.length; }); return n || 'none'; };
        console.log('§CLASH_REPLY request=' + reqUU.slice(0, 8) + ' thread=' + plan.thread + ' note_chars=' + _s(note).length + ' photo=' + sum('photo') + ' voice=' + sum('voice') + ' update=1 team=' + team);
        S.note = ''; S.files = []; var ne = _el('clash-reply-note'); if (ne) ne.value = ''; _renderFiles(); _say(lines.join('\n'));
        return { ok: true, plan: plan, team: team, kept: kept };
      } catch (e) {
        console.log('§CLASH_REPLY_REFUSED why=' + (e && e.message)); _say(fill(_msg('ui_reply_err'), { why: e && e.message })); return { ok: false, why: 'error', msg: e && e.message };
      } finally { _sending = false; }
    };

    A.openClashReply = async function () {
      var p = document.getElementById(ID);
      if (!p) {
        var body = document.createElement('div');
        body.innerHTML = '<div style="padding:4px 4px 8px;margin-right:34px;font:600 18px sans-serif;color:#fff"></div>' +
          '<textarea id="clash-reply-note" rows="3" style="width:100%;box-sizing:border-box;font:16px sans-serif;padding:8px;border-radius:8px;border:1px solid #555;background:#111;color:#fff"></textarea>' +
          '<pre id="clash-reply-files" style="margin:6px 4px;white-space:pre-wrap;word-break:break-all;font:12px monospace;color:#ccc"></pre>' +
          '<div id="clash-reply-actions" style="display:flex;gap:8px;padding:4px 0"></div>' +
          '<div id="clash-reply-status" style="margin:6px 4px;white-space:pre-wrap;font:15px sans-serif;color:#ffd54f"></div>';
        body.firstChild.textContent = _msg('ui_reply');
        var ac = body.querySelector('#clash-reply-actions'), btn = function (id, text, bg, fn) {
          var b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = text;
          b.style.cssText = 'flex:1;min-height:44px;border:0;border-radius:10px;background:' + bg + ';color:#000;font:600 16px sans-serif';
          b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); ac.appendChild(b); return b; };
        btn('clash-reply-photo', '\u{1F4F7} ' + _msg('ui_reply_photo'), '#ddd', _photo);
        if (HAS_VOICE) btn('clash-reply-voice', '\u{1F3A4} ' + _msg('ui_reply_voice'), '#ddd', _voice);
        btn('clash-reply-send', _msg('ui_reply_send'), '#4fc3f7', function () { A.sendClashReply(); });
        body.querySelector('#clash-reply-note').placeholder = _msg('ui_reply_note');
        p = A.createPanel(ID, { closable: true, style: { position: 'fixed', top: '120px', left: '8px', zIndex: '1101', width: '340px', padding: '14px 12px' }, content: body });
      }
      p.style.display = 'block';
      var ne = p.querySelector('#clash-reply-note'); ne.value = S.note; _renderFiles();
      return p;
    };
    console.log('§CLASH_REPLY_READY voice=' + HAS_VOICE);
  }

  root.ClashReply = API; root.setupClashReply = setupClashReply;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
