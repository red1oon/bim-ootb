// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// erp/clog.js - the twin of iDempiere's logger: org.compiere.util.CLogger + CLogMgt + CLogErrorBuffer + CLogFormatter (org.adempiere.base/src/org/compiere/util/).
// Spec: bim-compiler prompts/SQL_DOCTOR.md §D12.1 (U0) - Witness: W-LOG-LEVELS (erp/tests/witness_clog.js). TWIN CARDINAL RULE: same levels, same default, same buffer rules as legacy.
// What it is NOT: the § lines. Those stay the test instrument and are untouched; this is the USER's log (Help > About > Errors, U1).
//   Levels       CLogMgt.LEVELS (CLogMgt.java:203-205), java.util.logging values; setLevel / getLevel / isLevel (:302-432); an unknown name is ignored (:374-385).
//   Default      WARNING (Ini.java:76 DEFAULT_TRACELEVEL); the About box saves the level to the properties file (AboutWindow.java:590-597), the twin's is localStorage 'idmp.ini.TraceLevel'.
//   Last error   saveError / retrieveError / peekError, saveWarning, saveInfo, resetLast (CLogger.java:141-358); a JS page has one thread, so the ThreadLocal is one slot.
//   Buffer       handler level INFO, clamp OFF->SEVERE and ALL/FINEST/FINER->FINE (CLogErrorBuffer.setLevel); keeps a record only when the ROOT level is INFO or finer
//                (isAddLogRecordToContext), the last LOG_SIZE=100 records and ERROR_SIZE=20 SEVERE, a history of each SEVERE; getColumnNames / getLogData / getRecords / resetBuffer.
//                NOT done: the System Issue row a SEVERE becomes when issue reporting is on (MIssue.create, CLogErrorBuffer.java:213) - SQL_DOCTOR.md D12-Q2, open.
//   Console      CLogConsole + CLogFormatter.format: "hh:mm:ss.SSS===========> Class.method: message" for SEVERE, "----------->" for WARNING, spaces for the rest; never a § line.
//   File         CLogFile (CLogFile.java; §D12.5, Witness W-LOG-FILE, erp/tests/witness_log_file.js): the log of ONE sign-in, kernel_erp_<yyyy-MM-dd>_<i>.log, in this browser's own storage (IndexedDB
//                'kernel_erp_log'; never the ERP's op-log, never synced). Every record that passes the root level; opened at the first record. Help > About > Errors > iDempiere Log lists and downloads them.
//                The twin's own addition: at Trace Level FINE or finer the § lines go to the FILE too, each a FINE record of the module that printed it; the console keeps them byte for byte.
//   Context      (§D12.2 U1) setContextProvider(fn): each record keeps rec.ctx = fn() ({AD_Window_ID, tableName, Record_ID, opTip}); not a column (L&F unchanged), read by U2 / U3.
//   Source       record.sourceMethodName from logp(level, cls, method, msg) (java.util.logging.Logger.logp), else the JS caller's frame name.
(function (global) {
  'use strict';
  function Level(name, value) { this.name = name; this.value = value; }
  Level.prototype.getName = function () { return this.name; };
  Level.prototype.intValue = function () { return this.value; };
  Level.prototype.toString = function () { return this.name; };
  var LV = {
    OFF: new Level('OFF', 2147483647), SEVERE: new Level('SEVERE', 1000), WARNING: new Level('WARNING', 900), INFO: new Level('INFO', 800),
    CONFIG: new Level('CONFIG', 700), FINE: new Level('FINE', 500), FINER: new Level('FINER', 400), FINEST: new Level('FINEST', 300), ALL: new Level('ALL', -2147483648)
  };
  var LEVELS = [LV.OFF, LV.SEVERE, LV.WARNING, LV.INFO, LV.CONFIG, LV.FINE, LV.FINER, LV.FINEST, LV.ALL];
  var DEFAULT_TRACELEVEL = 'WARNING', KEY = 'idmp.ini.TraceLevel', LOG_SIZE = 100, ERROR_SIZE = 20;
  function toLevel(x) {
    if (x instanceof Level) return x;
    if (x == null) return null;
    var s = String(x);
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].name === s || String(LEVELS[i].value) === s) return LEVELS[i];
    return null;
  }
  function ValueNamePair(value, name) { this.value = value; this.name = name; }
  ValueNamePair.prototype.getValue = function () { return this.value; };
  ValueNamePair.prototype.getID = function () { return this.value; };
  ValueNamePair.prototype.getName = function () { return this.name; };
  ValueNamePair.prototype.toString = function () { return this.name; };
  function memStore() { var m = {}; return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); } }; }
  function pageStore() { try { if (global.localStorage && typeof global.localStorage.getItem === 'function') return global.localStorage; } catch (e) { /* storage blocked */ } return null; }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  // java.sql.Timestamp's digits, local time, always three of a second: yyyy-MM-dd hh:mm:ss.SSS
  function stamp(ms) { var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2) + ' ' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2) + '.' + pad(d.getMilliseconds(), 3); }
  function callerName(depth) {                                                                                     // the JS frame that called the logger (java.util.logging infers the source the same way)
    var st = String((new Error()).stack || '').split('\n'), line = st[/@/.test(st[0]) ? depth - 1 : depth] || '', m = /at (?:new )?([^\s(]+) \(/.exec(line) || /^([^@\s]+)@/.exec(line);
    if (!m) return null;
    var n = m[1].split('.'); n = n[n.length - 1];
    return n && n !== '<anonymous>' && n !== 'Object' ? n : null;
  }

  // create(opts) - one logging system (legacy has ONE per JVM; the witness makes fresh ones over the same storage to prove the level is read back, L8).
  //   opts.storage (getItem/setItem; default localStorage, else memory) · opts.now() epoch ms for the record time (default the host clock: a log stamp is not book data) · opts.out(line) console writer
  //   opts.indexedDB where the log files are kept (default the page's; none in node: no file) · opts.tap the § lines at FINE (the page's one logger)
  //   opts.mutant 'nogate' | 'invert' | 'noclamp' (witness only, CLOG_MUTANTS)
  function create(opts) {
    opts = opts || {};
    var store = opts.storage || pageStore() || memStore(), now = opts.now || function () { return Date.now(); }, mutant = opts.mutant || null;
    var out = opts.out || function (s) { if (typeof console !== 'undefined') console.log(s); };
    var stored = null; try { stored = toLevel(store.getItem(KEY)); } catch (e) { stored = null; }
    var root = stored || toLevel(DEFAULT_TRACELEVEL), loggers = {};
    var ctxProvider = null;                                                                                        // §D12.2: set ONCE by the page (setContextProvider)
    function passes(recLevel, threshold) {                                                                         // java.util.logging Logger.isLoggable: level < threshold or threshold OFF -> not logged
      if (mutant === 'invert') return threshold.value !== LV.OFF.value && recLevel.value <= threshold.value;
      return threshold.value !== LV.OFF.value && recLevel.value >= threshold.value;
    }

    // ── CLogFormatter ──
    var CLogFormatter = {
      getClassMethod: function (record) {                                                                          // CLogFormatter.java:203-230
        var className = record.loggerName, sb = '';
        if (className == null || className.indexOf('default') !== -1 || className.indexOf('global') !== -1) className = record.sourceClassName;
        if (className != null) { var i = className.lastIndexOf('.'); sb += i !== -1 ? className.substring(i + 1) : className; } else sb += String(record.loggerName);
        if (record.sourceMethodName != null) sb += '.' + record.sourceMethodName;
        return sb === 'Trace.printStack' ? '' : sb;
      },
      getParameters: function (record) { return (record.parameters || []).map(String).join(', '); },              // :234-248
      getExceptionTrace: function (record) { var t = record.thrown; if (t == null) return null; return String((t && t.stack) || t); },
      format: function (record) {                                                                                  // :95-144 (the short time, the level marker, Class.method: message (params))
        var ts = stamp(record.millis).slice(11), lv = record.level, sp;
        if (lv === LV.SEVERE) sp = '===========> '; else if (lv === LV.WARNING) sp = '-----------> ';
        else sp = '                          '.substring(0, lv === LV.INFO ? 1 : lv === LV.CONFIG ? 3 : lv === LV.FINE ? 5 : lv === LV.FINER ? 7 : lv === LV.FINEST ? 9 : 11);
        var p = CLogFormatter.getParameters(record), t = CLogFormatter.getExceptionTrace(record);
        return ts + sp + CLogFormatter.getClassMethod(record) + ': ' + record.message + (p.length ? ' (' + p + ')' : '') + '\n' + (t ? t + '\n' : '');   // :141-144 NL after the message, the trace + NL (SQL_DOCTOR.md §D12.2: getErrorInfo concatenates records)
      }
    };

    // ── CLogErrorBuffer ── (one session: the twin page is one session; resetBuffer at login is the caller's, as legacy's ctx is per session)
    var buf = { level: LV.INFO, logs: [], errors: [], history: [] };
    var CLogErrorBuffer = {
      LOG_SIZE: LOG_SIZE, ERROR_SIZE: ERROR_SIZE,
      getLevel: function () { return buf.level; },
      setLevel: function (newLevel) {                                                                              // the clamp of CLogErrorBuffer.setLevel
        var l = toLevel(newLevel); if (l == null) return;
        if (mutant === 'noclamp') { buf.level = l; return; }
        if (l === LV.OFF) buf.level = LV.SEVERE;
        else if (l === LV.ALL || l === LV.FINEST || l === LV.FINER) buf.level = LV.FINE;
        else buf.level = l;
      },
      isAddLogRecordToContext: function () { return mutant === 'nogate' ? true : root.value <= LV.INFO.value; },
      publish: function (record) {
        if (!passes(record.level, buf.level)) return;
        var add = CLogErrorBuffer.isAddLogRecordToContext();
        if (add) { if (buf.logs.length >= LOG_SIZE) buf.logs.shift(); buf.logs.push(record); }
        if (record.level === LV.SEVERE && add) {
          if (buf.errors.length >= ERROR_SIZE) buf.errors.shift();
          buf.errors.push(record);
          var h = [];                                                                                              // the SEVERE itself + up to 10 records before it, stopping at the previous SEVERE
          for (var i = buf.logs.length - 1; i >= 0; i--) {
            var rec = buf.logs[i];
            if (rec.level === LV.SEVERE) { if (h.length === 0) h.push(rec); else break; }
            else { h.push(rec); if (h.length > 10) break; }
          }
          if (buf.history.length >= ERROR_SIZE) buf.history.shift();
          buf.history.push(h.reverse());
        }
      },
      getColumnNames: function (msg) {                                                                             // :getColumnNames (Msg.getMsg of each; the caller passes its Msg, else the key itself)
        var M = typeof msg === 'function' ? msg : function (k) { return k; };
        return ['DateTime', 'Level', 'Class.Method', 'Message', 'Parameter', 'Trace'].map(function (k) { return M(k); });
      },
      getRecords: function (errorsOnly) { return (errorsOnly ? buf.errors : buf.logs).slice(); },
      getLogData: function (errorsOnly) {
        return CLogErrorBuffer.getRecords(errorsOnly).map(function (r) {
          return [r.millis, r.level.getName(), CLogFormatter.getClassMethod(r), r.message, CLogFormatter.getParameters(r), CLogFormatter.getExceptionTrace(r)];
        });
      },
      getHistory: function () { return buf.history.map(function (h) { return h.slice(); }); },
      resetBuffer: function (errorsOnly) { buf.errors.length = 0; buf.history.length = 0; if (!errorsOnly) buf.logs.length = 0; }
    };
    // §D12.3 P2 (bim-compiler prompts/SQL_DOCTOR.md) - RUNTIME SINCE LOGIN: legacy's Errors tab is empty at the default WARNING (isAddLogRecordToContext), so the doctor's Checkup has its OWN
    //   handler: every WARNING / SEVERE record since login, whatever the trace level (the logger's own isLoggable still applies, as in legacy). Not shown in the Errors tab (L&F unchanged).
    //   Each record gets a stable number (seq) the Checkup's Inspect follow-up names. The last 100, the SEVERE among them kept for the last 20.
    var rt = { seq: 0, recs: [] };
    var RuntimeCollector = {
      publish: function (record) {
        if (record.level.value < LV.WARNING.value) return;
        record.seq = ++rt.seq; rt.recs.push(record);
        if (rt.recs.length > LOG_SIZE) { var sev = rt.recs.filter(function (r) { return r.level === LV.SEVERE; }).length, i = 0;
          while (rt.recs.length > LOG_SIZE && i < rt.recs.length) { if (rt.recs[i].level !== LV.SEVERE || sev > ERROR_SIZE) { if (rt.recs[i].level === LV.SEVERE) sev--; rt.recs.splice(i, 1); } else i++; } }
      },
      getRecords: function () { return rt.recs.slice(); },
      get: function (seq) { for (var i = 0; i < rt.recs.length; i++) if (rt.recs[i].seq === Number(seq)) return rt.recs[i]; return null; },
      reset: function () { rt.recs.length = 0; }
    };
    // the code path of a record: the frames of its thrown error, else of the logging call (file, function, line), helpers of this file removed
    function stackOf(thrown) {
      var st = String((thrown && thrown.stack) || (new Error()).stack || ''), out = [];
      st.split('\n').forEach(function (ln) {
        var m = /at\s+(?:async\s+)?(?:(.+?)\s+\()?((?:https?:\/\/[^\s)]+?|\/[^\s):]+)):(\d+):\d+\)?\s*$/.exec(ln) || /^([^@]*)@((?:https?:\/\/|\/).+?):(\d+):\d+$/.exec(ln); if (!m) return;   // the second: Firefox
        var file = m[2].replace(/^https?:\/\/[^/]+\//, '').replace(/[?#].*$/, ''); if (/clog\.js$/.test(file)) return;
        out.push({ fn: m[1] || '', file: file, line: +m[3] });
      });
      return out.slice(0, 16);
    }
    var CLogConsole = { level: LV.ALL, publish: function (record) { if (passes(record.level, CLogConsole.level)) out(CLogFormatter.format(record).replace(/\n$/, '')); } };   // console.log adds its own line end

    // ── CLogFile ── (CLogFile.java) the third of legacy's handlers, its own level ALL (:95): what passes the root level is in the file. §D12.5 (bim-compiler prompts/SQL_DOCTOR.md)
    //   Kept: KEEP_DAYS = legacy's own Delete Trace Logs process (DeleteTraceLogs.java; AD_Process 200156, KeepLogDays default 7); the two sizes are the twin's (a browser's storage is not
    //   a server's disk). Measured: the trade cycle of the ERP course's lessons 2 to 6 writes 0 bytes at WARNING (nothing refused) and 7.6 MB at FINE; so a file holds one whole cycle and the folder about six.
    var idb = opts.indexedDB !== undefined ? opts.indexedDB : (typeof window !== 'undefined' ? window.indexedDB : null), LOG_DB = 'kernel_erp_log', KEEP_DAYS = 7, KEEP_BYTES = 50 << 20, FILE_BYTES = 10 << 20;
    var cur = fresh(), chain = Promise.resolve(), dbp = null, told = false;
    function fresh() { return { name: null, date: null, text: '', records: 0, head: false }; }
    function openLog() {   // at the first record, never before
      return dbp || (dbp = new Promise(function (ok, no) {
        var rq = idb.open(LOG_DB, 1); rq.onupgradeneeded = function () { rq.result.createObjectStore('file', { keyPath: 'name' }); rq.result.createObjectStore('part'); }; rq.onsuccess = function () { ok(rq.result); }; rq.onerror = function () { no(rq.error); };
        if (global.addEventListener) global.addEventListener('pagehide', function () { CLogFile.flush(); });
      }));
    }
    function createFile(taken, millis) {   // :139-168 the date, then the first free number of 0 to 99; else the date and the time
      for (var i = 0, d = stamp(millis).slice(0, 10), n; i < 100; i++) if (taken.indexOf(n = 'kernel_erp_' + d + '_' + i + '.log') < 0) return n;
      return 'kernel_erp_' + stamp(millis).slice(0, 19).replace(/[ :]/g, '-') + '.log';
    }
    function partsOf(name) { return global.IDBKeyRange.bound([name], [name, []]); }
    function append(f) {
      var t = f.text; if (!t) return null; f.text = '';
      return openLog().then(function (db) { return new Promise(function (ok, no) {
        var tx = db.transaction(['file', 'part'], 'readwrite'), F = tx.objectStore('file'), P = tx.objectStore('part'), me = null;
        tx.oncomplete = function () { f.name = me.name; if (me.size > FILE_BYTES && cur === f) CLogFile.rotateLog(); ok(); }; tx.onabort = function () { no(tx.error); };
        F.getAll().onsuccess = function (e) {
          var all = e.target.result, ms = now(), total = 0; me = all.filter(function (x) { return x.name === f.name; })[0];
          if (!me) me = { name: f.name || createFile(all.map(function (x) { return x.name; }), ms), size: 0, parts: 0 };
          me.size += new Blob([t]).size; me.parts++; me.last = ms; F.put(me); P.put(t, [me.name, me.parts]); total = me.size;
          all.filter(function (x) { return x.name !== me.name; }).sort(function (a, b) { return b.last - a.last; }).forEach(function (x) { total += x.size; if (total > KEEP_BYTES || ms - x.last > KEEP_DAYS * 864e5) { F.delete(x.name); P.delete(partsOf(x.name)); } });
        };
      }); });
    }
    function readLog(store, how) { return CLogFile.flush().then(openLog).then(function (db) { return new Promise(function (ok, no) { var rq = how(db.transaction(store).objectStore(store)); rq.onsuccess = function () { ok(rq.result); }; rq.onerror = function () { no(rq.error); }; }); }); }
    var CLogFile = {
      KEEP_DAYS: KEEP_DAYS, KEEP_BYTES: KEEP_BYTES, FILE_BYTES: FILE_BYTES,
      publish: function (record) {                                                                                 // :297-330
        if (!idb) return;
        var day = stamp(record.millis).slice(0, 10); if (cur.date && cur.date !== day) CLogFile.rotateLog(); cur.date = day;   // rotateLog(time) :214-220
        if (!cur.head) { cur.head = true; cur.text += '*** ' + stamp(now()).replace(/0{1,2}$/, '') + ' idempiere Log (CLogFile) ***\n'; }   // CLogFormatter.getHead
        cur.text += CLogFormatter.format(record); cur.records++;
        if (record.level === LV.SEVERE || record.level === LV.WARNING || record.level === LV.OFF || cur.records % 10 === 0) CLogFile.flush();   // :325-330
      },
      flush: function () { var f = cur; chain = chain.then(function () { return append(f); }).catch(function (e) { if (!told) { told = true; console.warn('CLogFile: ' + ((e && e.message) || e)); } }); return chain; },   // Handler.reportError
      rotateLog: function () { if (cur.text) CLogFile.flush(); cur = fresh(); },                                    // :226-229; the page calls it at each sign-in
      getFileName: function () { return cur.name || ''; },
      getLogDirectory: function () { return 'IndexedDB ' + LOG_DB; },
      listFiles: function () { return readLog('file', function (s) { return s.getAll(); }); },                      // by name, as Arrays.sort(files) (FolderBrowser.java:163)
      read: function (name) { return readLog('part', function (s) { return s.getAll(partsOf(name)); }).then(function (p) { return p.join(''); }); }
    };
    // the § lines at FINE or finer: the console method is wrapped only while the level asks for it, and prints first, untouched
    var tapped = null;
    function tapLines() {
      var on = !!(opts.tap && idb) && root.value <= LV.FINE.value; if (on === !!tapped) return; var was = tapped; tapped = on ? {} : null;
      ['log', 'warn', 'error'].forEach(function (k) {
        if (!on) { if (console[k] === was[k].mine) console[k] = was[k].plain; return; }
        var plain = console[k], mine = function () { plain.apply(console, arguments); if (tapped && typeof arguments[0] === 'string' && arguments[0].charAt(0) === '§') lineToFile(arguments); }; tapped[k] = { plain: plain, mine: mine }; console[k] = mine;
      });
    }
    function lineToFile(args) {
      var at = stackOf()[0] || { file: 'console', fn: '' }, mod = at.file.replace(/^.*\//, '').replace(/\.\w+$/, ''), fn = at.fn.replace(/[/<]+$/, '').split(/[./]/).pop();
      CLogFile.publish({ level: LV.FINE, loggerName: mod, sourceClassName: mod, sourceMethodName: fn && fn !== '<anonymous>' ? fn : null, message: Array.prototype.map.call(args, String).join(' '), millis: now(), parameters: null, thrown: Array.prototype.filter.call(args, function (a) { return a instanceof Error; })[0] || null });
    }
    var HANDLERS = [CLogConsole, CLogErrorBuffer, RuntimeCollector, CLogFile];

    // ── CLogMgt ──
    var CLogMgt = {
      LEVELS: LEVELS, KEY: KEY, DEFAULT_TRACELEVEL: DEFAULT_TRACELEVEL,
      getLevel: function () { return root; },
      getLevelAsInt: function () { return root.value; },
      isLevel: function (level) { var l = toLevel(level); return l != null && l.value >= root.value; },
      isLevelAll: function () { return root.value === LV.ALL.value; },
      isLevelFinest: function () { return root.value <= LV.FINEST.value; },
      isLevelFiner: function () { return root.value <= LV.FINER.value; },
      isLevelFine: function () { return root.value <= LV.FINE.value; },
      isLevelInfo: function () { return root.value <= LV.INFO.value; },
      // setLevel(level | name) - root and every logger (:302-345); setLevel(loggerName, level) - one logger only. An unknown name is ignored (:374-385).
      setLevel: function (a, b) {
        if (arguments.length >= 2 && a) { var l1 = toLevel(b); if (l1 == null) return; CLogger.getCLogger(String(a)).setLevel(l1); return; }
        var l = toLevel(arguments.length >= 2 ? b : a); if (l == null) return;
        root = l; Object.keys(loggers).forEach(function (k) { loggers[k].level = null; }); tapLines();
      },
      // saveLevel - AboutWindow.setTraceLevel :590-597: CLogMgt.setLevel + Ini.setProperty(P_TRACELEVEL) + Ini.saveProperties
      saveLevel: function (level) { CLogMgt.setLevel(level); try { store.setItem(KEY, root.getName()); } catch (e) { /* storage blocked: the level holds for this page */ } return root; },
      getStoredLevel: function () { try { return store.getItem(KEY); } catch (e) { return null; } },
      getLoggerNames: function () { return Object.keys(loggers).sort(); }                                             // LogManager.getLoggerNames (CLogMgt.setLevel :336 walks it)
    };

    // ── CLogger ──
    var last = { error: null, exception: null, warning: null, info: null };
    function CLogger(name) { this.name = name; this.level = null; }
    CLogger.prototype.getName = function () { return this.name; };
    CLogger.prototype.getLevel = function () { return this.level; };
    CLogger.prototype.setLevel = function (l) { this.level = toLevel(l); };
    CLogger.prototype.isLoggable = function (level) { var l = toLevel(level); return l != null && passes(l, this.level || root); };
    CLogger.prototype._emit = function (level, method, msg, thrown, params) {
      var l = toLevel(level); if (l == null || !this.isLoggable(l)) return null;
      var rec = { level: l, loggerName: this.name, message: msg == null ? 'null' : String(msg), millis: now(), sourceClassName: this.name,
        sourceMethodName: method != null ? method : callerName(4), thrown: thrown || null, parameters: params || null };
      if (ctxProvider) { try { rec.ctx = ctxProvider(); } catch (eC) { rec.ctx = null; } }
      if (l.value >= LV.WARNING.value) rec.stack = stackOf(thrown);                                                    // §D12.3 P2: the code path of a WARNING / SEVERE (Inspect ranks the lens's statements by it)                      // §D12.2 U1 the context hook: WHERE it happened (window, record, kernel op tip), for U2 / U3; never a column
      for (var i = 0; i < HANDLERS.length; i++) HANDLERS[i].publish(rec);
      return rec;
    };
    // log(level, msg[, thrown | param | params[]]) - java.util.logging.Logger.log overloads
    CLogger.prototype.log = function (level, msg, x) {
      var thrown = x instanceof Error ? x : null, params = x == null || thrown ? null : (Array.isArray(x) ? x : [x]);
      return this._emit(level, null, msg, thrown, params);
    };
    CLogger.prototype.logp = function (level, sourceClass, sourceMethod, msg, x) {
      var thrown = x instanceof Error ? x : null, params = x == null || thrown ? null : (Array.isArray(x) ? x : [x]);
      return this._emit(level, sourceMethod == null ? null : String(sourceMethod), msg, thrown, params);
    };
    ['severe', 'warning', 'info', 'config', 'fine', 'finer', 'finest'].forEach(function (k) {
      var l = LV[k.toUpperCase()];
      CLogger.prototype[k] = function (msg) { return this._emit(l, null, msg, null, null); };
    });
    // saveError(AD_Message, message | Exception [, Exception] [, issueError=true]) - CLogger.java:141-217
    CLogger.prototype.saveError = function (AD_Message, b, c, d) {
      var message = b, ex = null, issueError = true;
      if (b instanceof Error) { ex = b; message = b.message; if (typeof c === 'boolean') issueError = c; }
      else { if (c instanceof Error) { ex = c; if (typeof d === 'boolean') issueError = d; } else if (typeof c === 'boolean') issueError = c; }
      if (ex) last.exception = ex;
      last.error = new ValueNamePair(AD_Message, message);
      if (issueError) this._emit(LV.SEVERE, callerName(3), AD_Message + ' - ' + message, null, null);
      return true;
    };
    // saveErrorp(sourceMethod, AD_Message, message[, issueError]) - TWIN-INTERNAL (logp's counterpart for saveError): a ported caller names the legacy method JUL would infer from
    //   the Java stack (e.g. PO.set_Value), since a JS helper's frame is not legacy's. Same effect as saveError otherwise (SQL_DOCTOR.md §D12.2).
    CLogger.prototype.saveErrorp = function (sourceMethod, AD_Message, message, issueError) {
      last.error = new ValueNamePair(AD_Message, message);
      if (issueError !== false) this._emit(LV.SEVERE, sourceMethod == null ? null : String(sourceMethod), AD_Message + ' - ' + message, null, null);
      return true;
    };
    CLogger.prototype.saveWarning = function (AD_Message, message) {                                              // :284-295
      last.warning = new ValueNamePair(AD_Message, message);
      this._emit(LV.WARNING, callerName(3), AD_Message + ' - ' + message, null, null);                    // if (true) //	issueError
      return true;
    };
    CLogger.prototype.saveInfo = function (AD_Message, message) { last.info = new ValueNamePair(AD_Message, message); return true; };  // :326-331
    CLogger.prototype.toString = function () { return 'CLogger[' + this.name + ',Level=' + (this.level || root).getName() + ']'; };
    function take(k) { var v = last[k]; last[k] = null; return v; }
    CLogger.getCLogger = function (className) {                                                                    // :41-100 (a class or its name)
      var n = typeof className === 'function' ? (className.name || 'default') : String(className == null ? '' : className);
      return loggers[n] || (loggers[n] = new CLogger(n));
    };
    CLogger.get = function () { return CLogger.getCLogger(''); };
    CLogger.retrieveError = function () { return take('error'); };
    CLogger.peekError = function () { return last.error; };
    CLogger.retrieveErrorString = function (defaultMsg) { var vp = take('error'); return vp == null ? defaultMsg : vp.getName(); };
    CLogger.retrieveException = function () { return take('exception'); };
    CLogger.peekException = function () { return last.exception; };
    CLogger.retrieveWarning = function () { return take('warning'); };
    CLogger.retrieveWarningString = function (defaultMsg) { var vp = take('warning'); return vp == null ? defaultMsg : vp.getName(); };
    CLogger.retrieveInfo = function () { return take('info'); };
    CLogger.resetLast = function () { last.error = null; last.exception = null; last.warning = null; last.info = null; };
    CLogger.getRootCause = function (t) { var c = t; while (c && c.cause && c.cause !== c) c = c.cause; return c; };

    function setContextProvider(fn) { ctxProvider = typeof fn === 'function' ? fn : null; }
    tapLines();
    return { CLogFile: CLogFile, setContextProvider: setContextProvider, RuntimeCollector: RuntimeCollector, stackOf: stackOf, Level: LV, LEVELS: LEVELS, CLogMgt: CLogMgt, CLogger: CLogger, CLogErrorBuffer: CLogErrorBuffer, CLogFormatter: CLogFormatter, ValueNamePair: ValueNamePair, toLevel: toLevel, create: create };
  }

  var CLog = create({ tap: true });
  if (typeof module !== 'undefined' && module.exports) module.exports = CLog;
  else global.CLog = CLog;
})(typeof window !== 'undefined' ? window : globalThis);
