// bonsai_oplog.js — Bonsai feature tree = the SIGNED kernel_ops op-log; geometry is a FOLD over it.
// prompts/BONSAI_KERNEL_RESEARCH.md Item 2 leg 3b (ride the signed chain in-viewer). This closes the
// doctrine loop proven headless by W-KERNEL-SIGNED: every authored feature commits as a signed op-group
// through the SHIPPED engine (window.KernelOps.commitGroup → hash chain + edge signature), the chain
// verifies (verifyChain), and the rendered solids are a pure deterministic fold of the verified log.
// ONE signed op-log now backs BOTH ERP records and BIM geometry — the same git-for-data substrate.
(function () {
  'use strict';
  const DictSave = window.DictSave || (typeof module !== 'undefined' && module.exports ? require('../common/dict_save.js') : null);   // the page loads common/dict_save.js first
  const TAG = '§OPLOG';
  const _base = (typeof document !== 'undefined' && document.currentScript) ? document.currentScript.src : location.href;
  const GEOM = "op_type LIKE 'GEOM%'";
  const SECRET = 'bonsai-modeller-demo-signer';   // W-SIGN demo edge key (binds sig to op_hash)

  async function sha256hex(s) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  const OpLog = {
    db: null, _n: 0, _cursor: 0, _signed: false,
    // §2 V-INCR (prompts/SPEC_INCREMENTAL_FOLD.md — Witness: W-VERIFY-INCR): the last point of the chain a FULL check
    // (or a verifyFrom that resumed from one) passed: {db, id, hash, count}. commit* resume from it instead of re-hashing
    // every row from genesis. Dropped by _dropVerified() whenever this.db is replaced or a row is rewritten behind it.
    _verified: null, _broken: null, _idleTimer: null, _idleMs: 2000,

    async _ensureDb() {
      if (this.db) return this.db;
      this._dropVerified('_ensureDb load');
      const SQL = await window.initSqlJs({ locateFile: f => new URL((f === 'sql-wasm.wasm' ? '../common/lib/' : 'lib/') + f, _base).href });
      // PERSISTENCE: restore the saved signed op-log — localStorage first, IndexedDB fallback (§AUTOSAVE_FIX,
      // SCALE_CHECK_TERMINAL_FINDINGS_2026-07-05.md Finding 4) if a Terminal-scale save overflowed localStorage's
      // quota and had to persist there instead. See _loadBytesEither() for the precedence rule.
      const restored = await this._loadBytesEither();
      if (restored.bytes) {
        try {
          this.db = new SQL.Database(restored.bytes);
          console.log(TAG + ' restored saved model bytes=' + restored.bytes.length + ' source=' + restored.source);
          if (restored.source === 'idb') console.log(TAG + ' §AUTOSAVE_FIX path=idb_fallback bytes=' + restored.bytes.length + ' reload_restore=true');
        } catch (e) { console.warn(TAG + ' restore failed ' + e); this.db = null; }
      }
      this._freshDb(SQL, this.db);
      // restore the group counter so new commits mint fresh gids (max existing group ordinal). §P8: scan BOTH
      // minted prefixes — a reloaded session whose max ordinal lives on a gesture-grp gid would otherwise
      // re-mint that ordinal and commitGroup's idempotency would SILENTLY return the old group instead of
      // committing the new gesture.
      try { const r = this.db.exec("SELECT gid FROM kernel_ops WHERE gid LIKE 'geom-grp-%' OR gid LIKE 'gesture-grp-%'"); if (r.length) this._n = r[0].values.reduce((m, v) => Math.max(m, parseInt(String(v[0]).replace(/^(geom|gesture)-grp-/, '')) || 0), 0); } catch (e) { }
      console.log(TAG + ' signed DB ready (kernel_ops chain + edge signer) groups=' + this._n);
      return this.db;
    },

    // §6b D1 (prompts/SPEC_DESIGNER_PARITY.md — Witness: W-OPLOG-CLEAR): the ONE fresh-DB step — the given (restored) DB or a new empty one, its
    // kernel_ops table, the edge signer (W-SIGN: every committed op carries a verifiable signature over its op_hash). _ensureDb and clear() both call it.
    _freshDb(SQL, db) {
      this._SQL = SQL;
      this.db = db || new SQL.Database();
      window.KernelOps.ensureTable(this.db);
      window.KernelOps.setSigner({
        sign: async (h) => sha256hex(SECRET + '|' + h),
        verify: async (h, s) => s === await sha256hex(SECRET + '|' + h)
      });
      this._signed = true;
      return this.db;
    },

    // ---- §2 V-INCR: the verified-point record + the idle full check ------------------------------------------------
    // WRITERS of kernel_ops rows found by grep over modeller/ + common/ (2026-12-11), and what each does to _verified:
    //   commitGroup INSERT (oplog.commit/commitGesture/commitSeedGroup, bom_tree_outliner, team_sync on its OWN scratch db) -> appends only, verifyFrom covers it
    //   _setUndone UPDATE undone (undo/redo/delete/setUndone) -> `undone` is not hashed, keeps _verified
    //   sealChain (Bonsai.exportDb, modeller.html) -> re-seals the WHOLE log: _dropVerified there
    //   KernelOps.compact / commitOp / undoOp / redoOp -> no caller on oplog.db in modeller/ or common/ (tests only)
    //   tamperFirstGeom -> the TEST tamper, deliberately NOT dropping (it plays "a writer behind the chain's back", W-VERIFY-INCR V2)
    //   db replaced: _ensureDb load, setModelKey, reload, importBytes, clear -> all call _dropVerified
    _dropVerified(why) {
      if (this._verified) console.log(TAG + ' §KRN_CHAIN verified-point dropped (' + why + ') id=' + this._verified.id);
      this._verified = null; this._broken = null;
      if (this._idleTimer) { clearTimeout(this._idleTimer); this._idleTimer = null; }
    },
    // The post-commit check: resume from _verified when it belongs to THIS db; any failure of the shortcut (anchor, torn row)
    // falls back to the full check so the verdict a caller sees is exactly what it saw before. A passing result re-arms _verified.
    async _verifyAfterCommit(db) {
      const KO = window.KernelOps, V = this._verified;
      let v = null;
      if (V && V.db === db && typeof KO.verifyFrom === 'function') {
        v = await KO.verifyFrom(db, { id: V.id, hash: V.hash, count: V.count });
        if (!v.ok) v = null;                       // anchor moved / row failed → the full check gives the real verdict
      }
      if (!v) v = await KO.verifyChain(db);
      if (v.ok && this.db === db) this._verified = { db, id: v.lastId || 0, hash: v.tip, count: v.len };
      return v;
    },
    _refuseIfBroken() {
      if (this._broken) throw new Error('commit refused: the signed chain failed its idle check (brokeAt=' + this._broken.brokeAt + ' ' + this._broken.why + ') — reopen the model');
    },
    // debounced idle FULL check after a commit: a payload change to an OLD row made inside this tab, outside commitGroup, is
    // not the commit's to catch (verifyFrom does not re-read old rows) — this is where it is caught.
    _scheduleIdleVerify() {
      if (this._idleTimer) clearTimeout(this._idleTimer);
      const db = this.db;
      this._idleTimer = setTimeout(() => {
        this._idleTimer = null;
        const run = async () => {
          if (this.db !== db) return;
          let v; try { v = await window.KernelOps.verifyChain(db); } catch (e) { console.warn(TAG + ' idle verify threw ' + e); return; }
          if (this.db !== db) return;              // the model was replaced while we hashed: that verdict is about a db nobody uses
          if (v.ok) {
            console.log('§KRN_CHAIN idle verify OK len=' + v.len + ' tip=' + String(v.tip).slice(0, 12) + '…');
            if (!this._verified || this._verified.db !== db || (v.lastId || 0) >= this._verified.id) this._verified = { db, id: v.lastId || 0, hash: v.tip, count: v.len };
          } else {
            this._broken = { brokeAt: v.brokeAt, why: v.why };
            console.log('§KRN_CHAIN_IDLE_FAIL brokeAt=' + v.brokeAt + ' why=' + v.why + ' — later commits are refused until the model is reopened');
            if (window.toast) window.toast('The signed history failed its integrity check (row ' + v.brokeAt + '). Editing is blocked — reopen the model.', 'error');
          }
        };
        if (typeof requestIdleCallback === 'function') requestIdleCallback(() => { run(); }, { timeout: 5000 }); else setTimeout(run, 0);
      }, this._idleMs);
    },

    // ---- PERSISTENCE: autosave the whole signed op-log to localStorage on every change; restore on boot.
    // A modelling session's kernel_ops db is small (KB–tens of KB) → well within the localStorage budget.
    _KEY: 'bonsai_model_v1',
    // §LOD400-STALL: byte-by-byte `s += String.fromCharCode(u8[i])` is a MILLIONS-of-calls string-concat loop —
    // invisible for the small db this comment's original assumption covers, but for a Terminal-scale ARC seed
    // (35,552 signed rows → a multi-MB db export) this turned out to be the SINGLE BIGGEST stall in the whole
    // open path: ~108s measured, dwarfing the (already-fixed) kernel_ops signing loop. Chunked
    // String.fromCharCode.apply produces the byte-for-byte IDENTICAL binary string (same btoa output) with
    // thousands of chunk calls instead of millions of single-char ones — a pure speed fix, zero output change.
    _b64(u8) {
      let s = '';
      const CHUNK = 0x8000;   // 32768 — safely under engines' String.fromCharCode.apply argument-count ceiling
      for (let i = 0; i < u8.length; i += CHUNK) { s += String.fromCharCode.apply(null, u8.subarray(i, i + CHUNK)); }
      return btoa(s);
    },
    _unb64(b64) { const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; },
    _loadBytes() { try { const s = localStorage.getItem(this._KEY); return s ? this._unb64(s) : null; } catch (e) { return null; } },

    // ── §AUTOSAVE_FIX (SCALE_CHECK_TERMINAL_FINDINGS_2026-07-05.md Finding 4) ──────────────────────────────
    // localStorage is ~5-10MB/origin; a Terminal-scale signed op-log export (35k+ rows, base64-encoded) can
    // exceed that — confirmed in the raw scale-check log: 20x "§OPLOG autosave FAILED ... QuotaExceededError
    // ... 'mo_Terminal' exceeded the quota". Before this fix that was console.error-only: the edit stayed
    // correct in-session but SILENTLY did not survive a reload — a real data-loss risk with zero visible signal.
    // Fix: on a caught save failure, fall back to IndexedDB (typically hundreds of MB-to-GB quota), reusing the
    // SAME 'bim_ootb_cache' IndexedDB database str_walker_outliner.js's _idbGetDb/_idbPutDb already use for the
    // building-geometry cache (own dedicated object store here, 'oplog_fallback', so the two caches never
    // collide on key-space) — no new IDB wrapper invented, same shape. IDB stores the raw Uint8Array directly
    // (no base64 needed — IndexedDB's structured clone handles binary natively), which is also strictly cheaper
    // than the localStorage path's chunked btoa() encode.
    _idbGet(key) {
      return new Promise((resolve) => {
        try {
          const rq = indexedDB.open('bim_ootb_cache');
          rq.onsuccess = () => {
            const idb = rq.result;
            if (!idb.objectStoreNames.contains('oplog_fallback')) { resolve(null); return; }
            try {
              const g = idb.transaction('oplog_fallback', 'readonly').objectStore('oplog_fallback').get(key);
              g.onsuccess = () => resolve(g.result || null);
              g.onerror = () => resolve(null);
            } catch (e) { resolve(null); }
          };
          rq.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    },
    _idbPut(key, bytes) {
      return new Promise((resolve) => {
        function put(idb) {
          try {
            const tx = idb.transaction('oplog_fallback', 'readwrite');
            tx.objectStore('oplog_fallback').put(bytes, key);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          } catch (e) { resolve(false); }
        }
        try {
          const rq = indexedDB.open('bim_ootb_cache');
          rq.onsuccess = () => {
            const idb = rq.result;
            if (idb.objectStoreNames.contains('oplog_fallback')) { put(idb); return; }
            const v = idb.version; idb.close();
            const up = indexedDB.open('bim_ootb_cache', v + 1);
            up.onupgradeneeded = () => { const d = up.result; if (!d.objectStoreNames.contains('oplog_fallback')) d.createObjectStore('oplog_fallback'); };
            up.onsuccess = () => put(up.result);
            up.onerror = () => resolve(false);
          };
          rq.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    },
    // §AUTOSAVE_FIX companion — clear()'s IndexedDB counterpart to localStorage.removeItem (Witness:
    // W-E2E-OPLOG-CLEAR-IDB). Same defensive shape as _idbGet/_idbPut above: try/catch around indexedDB.open,
    // every error path resolve(false), never throw. A missing store means nothing to delete → resolve(false).
    _idbDelete(key) {
      return new Promise((resolve) => {
        try {
          const rq = indexedDB.open('bim_ootb_cache');
          rq.onsuccess = () => {
            const idb = rq.result;
            if (!idb.objectStoreNames.contains('oplog_fallback')) { resolve(false); return; }
            try {
              const tx = idb.transaction('oplog_fallback', 'readwrite');
              tx.objectStore('oplog_fallback').delete(key);
              tx.oncomplete = () => resolve(true);
              tx.onerror = () => resolve(false);
            } catch (e) { resolve(false); }
          };
          rq.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      });
    },
    // Restore precedence: localStorage first (the common case, zero async cost); if empty, check the IDB
    // fallback (a prior save that overflowed localStorage). If BOTH exist (localStorage held an older,
    // pre-overflow save; IDB holds a later fallback save, or vice versa on a since-cleared localStorage),
    // prefer the LONGER export — kernel_ops is append-only (only clear() shrinks it, which empties both keys
    // together), so a longer byte length is measurably the more-complete history, never an invented guess.
    async _loadBytesEither() {
      const ls = this._loadBytes();
      const idb = await this._idbGet(this._KEY);
      if (ls && idb) {
        if (idb.length > ls.length) { console.log(TAG + ' §AUTOSAVE_FIX both localStorage(' + ls.length + 'B) and IDB(' + idb.length + 'B) present for key=' + this._KEY + ' — IDB is longer (more complete), preferring it'); return { bytes: idb, source: 'idb' }; }
        return { bytes: ls, source: 'localStorage' };
      }
      if (idb) return { bytes: idb, source: 'idb' };
      if (ls) return { bytes: ls, source: 'localStorage' };
      return { bytes: null, source: 'none' };
    },
    // A save failure (e.g. QuotaExceededError — localStorage is typically ~5-10MB/origin, and a Terminal-scale
    // export can approach or exceed that) used to be console.error-only, no recovery — the user's edits stayed
    // correct in-session but silently did NOT survive a reload. Now: fall back to the IndexedDB store above so
    // the edit actually persists, and surface a one-time visible toast (reusing modeller.html's existing
    // window.toast() mechanism — no new UI-notice code) so a silent-forever failure never recurs either.
    // §AUTOSAVE_FIX STICKY (SCALE_CHECK_TERMINAL_FINDINGS_2026-07-05.md Finding 4 — UPDATE 2026-07-07, Witness:
    // W-E2E-OPLOG-CLEAR-IDB K7-K9): once ONE save has overflowed localStorage, every later save this session is
    // doomed too (the op-log only grows — kernel_ops is append-only) — yet _save() re-attempted the synchronous
    // setItem on EVERY _emit(), throwing+catching a real QuotaExceededError per edit for the rest of the session
    // (the repeated "§OPLOG autosave FAILED ... QuotaExceededError" spam a real user saw twice in one session).
    // _useIdbOnly remembers the first failure and skips straight to the IDB fallback path from then on. The
    // fallback write + one-time toast logic itself is UNCHANGED — factored into _saveIdbFallback() so the catch
    // path and the sticky skip-path share it (no duplicated toast/_idbFallbackNotified logic).
    _useIdbOnly: false,
    _saveIdbFallback(bytes) {
      this._idbPut(this._KEY, bytes).then((ok) => {
        if (ok) {
          console.log(TAG + ' §AUTOSAVE_FIX path=idb_fallback bytes=' + bytes.length + ' key=' + this._KEY);
          if (!this._idbFallbackNotified && window.toast) {
            this._idbFallbackNotified = true;
            window.toast('This model is too large for quick-save storage — now autosaving via a larger backup store (your edits are safe).', 'info');
          }
        } else {
          console.error(TAG + ' §AUTOSAVE_FIX path=idb_fallback FAILED bytes=' + bytes.length + ' key=' + this._KEY + ' — this edit may NOT survive a reload');
          if (window.toast) window.toast('⚠ Autosave failed — this edit may not survive a reload. Use Export ▸ Native .db to be safe.', 'error');
        }
      });
    },
    // §2026-10-06 FINDING (BIMCompiler prompts/MODELLER_MASTER.md; bim-ootb #4217 — Witness: W-MODELLER-PERSIST): the saved log lives in localStorage + IndexedDB,
    // which a browser may evict (Safari ~7 days) unless asked to keep it. Ask ONCE per page, on the first autosave, through the ONE existing implementation
    // (common/file_store.js persist(), logged §FILESTORE-PERSIST), loaded here on first use so the page open pays nothing. Never a second persist() call of our own.
    _persistAsked: false,
    _askPersist() {
      if (this._persistAsked) return;
      this._persistAsked = true;
      const ask = () => { try { window.FileStore.persist(); } catch (e) { console.warn(TAG + ' persist not asked: ' + e); } };
      if (window.FileStore) return ask();
      if (typeof document === 'undefined') return;
      const s = document.createElement('script'); s.src = new URL('../common/file_store.js?v=0610e492', _base).href;
      s.onload = ask; s.onerror = () => console.warn(TAG + ' LOAD_FAIL file_store.js (persistent storage not asked)');
      document.head.appendChild(s);
    },
    _save() {
      if (!this.db) return;
      this._askPersist();
      let bytes;
      try { bytes = this.db.export(); } catch (e) { console.error(TAG + ' autosave FAILED — could not export db ' + e); return; }
      if (this._useIdbOnly) { this._saveIdbFallback(bytes); return; }   // sticky: don't re-run the doomed setItem
      try {
        localStorage.setItem(this._KEY, this._b64(bytes));
      } catch (e) {
        console.error(TAG + ' autosave FAILED to localStorage (edits stay in-session; falling back to IndexedDB) ' + e);
        this._useIdbOnly = true;                                        // remember: this session's saves go to IDB now
        this._saveIdbFallback(bytes);
      }
    },

    // Boot-time restore: ensure the db (loads saved bytes), then fold it to the scene if non-empty.
    async restore() {
      this.lastLoad = null;   // §6.4: set by _loadFold when the saved log is folded
      await this._ensureDb();
      if (this.length) { await this._loadFold(undefined, 'restore'); this._emit(false); }   // notify-only: bytes just came FROM storage
      console.log(TAG + ' restore active=' + this.length);
      return this.length;
    },

    // Re-read the signed op-log from the SHARED store (localStorage) WITHOUT clearing it, then re-fold to scene.
    // The Connect Scene identity channel (CONNECT_SCENE_SPEC.md P3) calls this: a commit in another surface grew
    // the shared signed chain → this surface reloads it and re-folds. verifyChain still holds (same signed log).
    async reload() {
      // Preserve the user's scrub position: if they are LIVE at the tip, follow to the new tip; if they are
      // scrubbed BACK reviewing history, a peer's commit must NOT yank them forward (it appends beyond cursor).
      const wasAtTip = this.db ? (this._cursor >= this.length) : true;
      const prevCursor = this._cursor;
      if (window.Bonsai && window.Bonsai.clearKernelCache) window.Bonsai.clearKernelCache();
      if (this.db) { try { this.db.close(); } catch (e) { } }
      this.db = null;                      // force _ensureDb to re-load the saved bytes from the shared store
      this._dropVerified('reload');
      await this._ensureDb();
      this._cursor = wasAtTip ? this.length : Math.min(prevCursor, this.length);
      await this._loadFold(this._cursor, 'reload');
      this._emit(false);                   // notify-only: we just re-READ the shared store another surface wrote
      console.log(TAG + ' reload active=' + this.length + ' cursor=' + this._cursor);
      return this.length;
    },

    // §EXPORT-NATIVE (prompts/EXPORT_MENU_NATIVE_DB.md — Witness: W-E2E-EXPORT-DB): load a native .db
    // (a signed kernel_ops op-log exported by Export ▸ Native .db) as the CURRENT model — the symmetric
    // READ of Bonsai.exportDb's sealChain→db.export() write. Discriminated + routed by _openBuffer (the
    // same code path #b-open uses) on its kernel_ops table; building-substrate .db files never reach here.
    // Verify the imported chain, fold to tip, persist under the current key. NON-INVENT: bytes are the model.
    async importBytes(u8) {
      await this._ensureDb();                             // SQL runtime + edge signer ready
      if (window.Bonsai && window.Bonsai.clearKernelCache) window.Bonsai.clearKernelCache();
      const SQL = await window.initSqlJs({ locateFile: f => new URL((f === 'sql-wasm.wasm' ? '../common/lib/' : 'lib/') + f, _base).href });   // cached module
      if (this.db) { try { this.db.close(); } catch (e) { } }
      this.db = new SQL.Database(u8);
      this._dropVerified('importBytes');
      window.KernelOps.ensureTable(this.db);
      // restore the group counter — the exact _ensureDb idiom (both minted gid prefixes, §P8)
      this._n = 0;
      try { const r = this.db.exec("SELECT gid FROM kernel_ops WHERE gid LIKE 'geom-grp-%' OR gid LIKE 'gesture-grp-%'"); if (r.length) this._n = r[0].values.reduce((m, v) => Math.max(m, parseInt(String(v[0]).replace(/^(geom|gesture)-grp-/, '')) || 0), 0); } catch (e) { }
      let v = null;
      try { v = await window.KernelOps.verifyChain(this.db); } catch (e) { console.warn(TAG + ' import verify threw ' + e); }
      this._cursor = this.length;
      const lf = await this._loadFold(this._cursor, 'importBytes');
      // §RELOAD-FOLD (SPEC_INCREMENTAL_FOLD.md §6.2 item 5): a file that names real meshes neither it nor this page carries (a .db exported
      // before §6) draws nothing for them — say so once, never a box
      if (lf && lf.missing && window.toast) window.toast('This file names ' + lf.missing + ' real shape(s) it does not carry: they are not drawn. Re-export it from a page with the building open.', 'error');
      this._save();                                       // the imported model persists like any authored one
      this._emit();
      console.log(TAG + ' §EXPORT-NATIVE imported ops=' + this.length + ' verify=' + !!(v && v.ok) + ' cursor=' + this._cursor);
      return { ops: this.length, verify: !!(v && v.ok) };
    },

    // §MO — point the op-log at a per-building EDITABLE INSTANCE (key 'mo_<building>'). The loaded
    // building DB (the fetched meta.db) is the PRISTINE REFERENCE — it lives in IndexedDB and is never
    // written here; this op-log is the editable fold and persists to localStorage under its OWN key. So
    // each resident carries its own signed edit history, and switching buildings never mutates either
    // the reference or another building's instance. Default key (the scratch model) is untouched until
    // a building sets one. (RESUME_MODELLER_WALK_SUBSTRATE task 3 — the mo_ editable instance.)
    async setModelKey(key) {
      if (!key || key === this._KEY) return this.length;
      this._save();                                       // flush the current instance under its OLD key
      if (window.Bonsai && window.Bonsai.clearKernelCache) window.Bonsai.clearKernelCache();
      if (this.db) { try { this.db.close(); } catch (e) { } }
      this.db = null; this._n = 0; this._cursor = 0; this._dropVerified('setModelKey');
      this._KEY = key;                                    // the editable instance is now mo_<building>
      await this._ensureDb();                             // load THIS building's saved op-log (empty on first open)
      this._cursor = this.length;
      if (this.length) await this._loadFold(this._cursor, 'setModelKey');
      this._emit(false);                   // notify-only: NEW key's bytes just loaded FROM storage (OLD key was flushed above)
      console.log(TAG + ' model key → ' + key + ' active=' + this.length + ' (reference stays pristine)');
      return this.length;
    },

    // §OUTLINER-STALL: every real mutating flow (commit — incl. the LEAF optimistic-append path, which does
    // NOT go through _foldUpto — commitSeedGroup, delete/undo/redo) calls _emit() unconditionally right after
    // touching kernel_ops. That makes _emit() the one safe choke point to invalidate the _geomOps() memo below;
    // clearing it in _foldUpto() alone (the originally drafted fix) would MISS the LEAF-commit path (bonsai_
    // oplog.js commit(): LEAF ops skip _foldUpto and append optimistically, but still _emit()).
    // §AUTOSAVE_FIX (follow-on to Finding 4 / W-E2E-OPLOG-CLEAR-IDB): _emit(false) = notify-only, used by the
    // 3 LOAD-only sites (restore/reload/setModelKey-after-load) that just read these exact bytes FROM storage —
    // re-saving them was a pure no-op write that burned localStorage quota. Every mutation path still calls
    // bare _emit() and persists exactly as before. Witness: W-E2E-OPLOG-LOAD-NO-AUTOSAVE.
    // §COMMIT-TAIL (SPEC_INCREMENTAL_FOLD.md §8): _emit no longer drops the _geomOps() read — every write keeps it current at the write
    // itself (_rowsAfterInsert / _rowsAfterFlip) and a write OpLog did not make is caught by the total_changes() token (_rowsGet).
    _emit(persist) { try { window.dispatchEvent(new CustomEvent('bonsai:oplog')); } catch (e) { } if (persist !== false) this._save(); },
    // clear() empties BOTH persisted copies of this._KEY — localStorage AND the §AUTOSAVE_FIX IndexedDB fallback
    // (the _loadBytesEither precedence comment above PROMISES "clear() ... empties both keys together"; before this
    // fix only localStorage was removed, so a Terminal-scale model whose autosave had overflowed into IDB silently
    // RESURRECTED from the stale IDB entry on the next open of the same key). The IDB purge is fire-and-forget —
    // same style as _save()'s _idbPut — because no clear() call site awaits it; the synchronous localStorage
    // removal + in-memory reset semantics stay exactly as before. Witness: W-E2E-OPLOG-CLEAR-IDB.
    // §6b D1: Clear leaves an EMPTY signed op-log (not none), so every reader answers 0 rows until the next commit; nothing is saved for it.
    clear() { if (this.db) { try { this.db.close(); } catch (e) { } } this.db = null; this._rows = null; this._opsCache = null; this._n = 0; this._cursor = 0; this._dropVerified('clear'); try { localStorage.removeItem(this._KEY); } catch (e) { } this._idbDelete(this._KEY);
      if (this._SQL) { this._freshDb(this._SQL); console.log(TAG + ' clear → empty signed DB rows=0'); }
      if (window.Bonsai && window.Bonsai.clearKernelCache) window.Bonsai.clearKernelCache(); this._emit(); },

    // Read the live GEOM ops out of the signed log, mapped to fold-op shape (parent rides in parameters).
    // §OUTLINER-STALL: memoized — before, a FRESH SQL scan+JSON.parse of every GEOM row on EVERY call; the Outliner's "Components"
    // category calls moveDeltaFor(id) ONCE PER matching row during paint, so painting N disc-walk fixtures cost O(N × total-ops).
    // Measured (real browser, SampleCastle ELEC walk, 2648 fixtures): a single Outliner paint went 176ms → 41,576ms (236x).
    // §COMMIT-TAIL (prompts/SPEC_INCREMENTAL_FOLD.md §8 — Witness: W-COMMIT-TAIL): that memo was dropped on EVERY write, and ~40 readers
    // follow each write (fold, Outliner, grid, history threads), so the first of them re-read every row: Terminal 35,552 rows, 127–230 ms
    // per commit, and undo / delete paid it twice more through _allGeom(). Now ONE read of every GEOM row (active AND undone, with gid) is
    // KEPT per db and maintained at OpLog's own writes — an insert appends the rows past the last id it saw (_rowsAfterInsert), an undone
    // flip flips the flag (_rowsAfterFlip). Any other write to the db is caught by a token, SQLite's total_changes() on this connection
    // recorded at every sync: a write OpLog did not make moves it and the next read rebuilds (§OPS-CACHE read why=foreign-write).
    // sql.js db.export() closes and re-opens the connection, which resets that counter, so export is watched on the db (_watchDb): it
    // re-arms the token when the read was current, and drops the read when it was not. _geomOps() derives the active list from the kept
    // read — a NEW array per change, so a caller holding the previous one keeps its snapshot.
    _rows: null,
    _tc(db) { try { return db.exec('SELECT total_changes()')[0].values[0][0]; } catch (e) { return -1; } },
    _watchDb(db) {
      if (!db || db.__opsWatched) return db;
      const self = this, ex = db.export;
      db.export = function () {
        const C = self._rows, mine = !!(C && C.db === db), sync = mine && C.tc === self._tc(db);
        const bytes = ex.apply(this, arguments);
        if (mine && self._rows === C) { if (sync) C.tc = self._tc(db); else { self._rows = null; self._opsCache = null; console.log(TAG + ' §OPS-CACHE dropped (export after a write OpLog did not make)'); } }
        return bytes;
      };
      db.__opsWatched = true;
      return db;
    },
    _rowsRead(db, where) {
      const r = db.exec("SELECT id, op_type, parameters, op_hash, undone, gid FROM kernel_ops WHERE " + GEOM + (where ? ' AND ' + where : '') + " ORDER BY id");
      return !r.length ? [] : r[0].values.map(v => { const p = JSON.parse(v[2]); return { id: v[0], undone: v[4], gid: v[5], op: { id: v[0], op_type: v[1], parameters: p, parent: p.parent, op_hash: v[3] } }; });
    },
    _maxId(db) { const r = db.exec('SELECT MAX(id) FROM kernel_ops'); return (r.length && r[0].values[0][0]) || 0; },
    _rowsFresh(db) { const C = this._rows; return !!(C && C.db === db && C.tc === this._tc(db)); },
    // otherRev: moves whenever rows OTHER than the kept GEOM rows may have changed (a foreign write, a new db, an OpLog insert or flip that
    // touched a non-GEOM row) — a reader of non-GEOM rows (the BOM tree's BOM_REPARENT rows) keys on it instead of re-querying every paint
    _otherRev: 0,
    otherRev() { if (!this.db) return -1; this._rowsGet(); return this._otherRev; },
    _rowsGet() {
      const db = this.db, C = this._rows;
      if (C && C.db === db && C.tc === this._tc(db)) return C;
      this._otherRev++;
      const why = !C ? 'first' : C.db !== db ? 'new-db' : 'foreign-write';
      const t0 = performance.now();
      this._watchDb(db);
      const all = this._rowsRead(db);
      this._rows = { db, all, maxId: this._maxId(db), tc: this._tc(db) };
      this._opsCache = null;
      console.log(TAG + ' §OPS-CACHE read rows=' + all.length + ' why=' + why + ' ms=' + (performance.now() - t0).toFixed(1));
      return this._rows;
    },
    // after commitGroup: C0 = the kept read when it was current BEFORE the write (else null). Append the rows past its last id.
    _rowsAfterInsert(db, C0) {
      if (!C0 || this._rows !== C0 || C0.db !== db) { this._rows = null; this._opsCache = null; return; }
      const add = this._rowsRead(db, 'id > ' + C0.maxId);
      if (add.length) C0.all = C0.all.concat(add);
      if (db.exec('SELECT COUNT(*) FROM kernel_ops WHERE id > ' + C0.maxId)[0].values[0][0] !== add.length) this._otherRev++;   // a non-GEOM row came in too
      if (C0.signed != null) C0.signed += db.exec('SELECT COUNT(*) FROM kernel_ops WHERE id > ' + C0.maxId + ' AND sig IS NOT NULL')[0].values[0][0];
      C0.maxId = this._maxId(db); C0.tc = this._tc(db); this._opsCache = null;
    },
    // the signed-row count commit() reports: counted once per read, then grown by the rows each insert added
    _signedCount(db) {
      const C = this._rows, cur = !!(C && C.db === db && C.tc === this._tc(db));
      if (cur && C.signed != null) return C.signed;
      const n = db.exec("SELECT COUNT(*) FROM kernel_ops WHERE sig IS NOT NULL")[0].values[0][0];
      if (cur) C.signed = n;
      return n;
    },
    _rowsAfterFlip(db, C0, ids, val) {
      if (!C0 || this._rows !== C0 || C0.db !== db) { this._rows = null; this._opsCache = null; return; }
      if (typeof window !== 'undefined' && window.__opsFlipDrop) { C0.tc = this._tc(db); this._opsCache = null; return; }   // W-COMMIT-TAIL RED control only: a missed flip
      const on = new Set(ids.map(Number)); let hit = 0;
      C0.all.forEach(r => { if (on.has(r.id)) { r.undone = val ? 1 : 0; hit++; } });
      if (hit !== on.size) this._otherRev++;   // an id that is not a kept GEOM row was flipped (or does not exist)
      C0.tc = this._tc(db); this._opsCache = null;
    },
    _geomOps() {
      if (this._opsCache && this._opsCacheDb === this.db && this._rowsFresh(this.db)) return this._opsCache;
      const C = this._rowsGet(), out = [];
      for (const r of C.all) if (!r.undone) out.push(r.op);
      this._opsCache = out; this._opsCacheDb = this.db;
      return out;
    },
    get length() { return this.db ? this._geomOps().length : 0; },
    get cursor() { return this._cursor; },

    // §L35 the meshes an op names by hash, kept with the op-log (outside the signed kernel_ops chain): a reload and a Native .db then rebuild what they name. Registered once per open DB, by the one gateway every fold passes.
    storeRealGeometry(entries) {
      if (!this.db || !entries || !entries.length) return 0;
      this.db.run('CREATE TABLE IF NOT EXISTS geom_assets (hash TEXT PRIMARY KEY, data TEXT NOT NULL)');
      const plain = (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v); let bytes = 0, n = 0;
      const C0 = this._rowsFresh(this.db) ? this._rows : null;   // §COMMIT-TAIL: geom_assets is not kernel_ops — the kept read stays current
      this.db.run('BEGIN');
      try { entries.forEach(e => { if (!e || !e.hash) return; const d = JSON.stringify(e, plain); DictSave.insertIgnore(this.db, 'geom_assets', { hash: e.hash, data: d }); bytes += d.length; n++; }); this.db.run('COMMIT'); }
      catch (err) { this.db.run('ROLLBACK'); throw err; }
      if (C0 && this._rows === C0) C0.tc = this._tc(this.db);
      console.log(TAG + ' §GEOM-ASSETS stored meshes=' + n + ' bytes=' + bytes);
      return n;
    },
    _registerStoredGeometry() {
      if (!this.db || this._assetsOf === this.db) return; const L = window.Bonsai && window.Bonsai.library; if (!L || !L.registerRealGeometry) return;
      this._assetsOf = this.db;
      const has = this.db.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='geom_assets'"); if (!has.length) return;
      const r = this.db.exec('SELECT data FROM geom_assets'); if (!r.length) return;
      L.registerRealGeometry(r[0].values.map(v => { const e = JSON.parse(v[0]); e.v = new Float32Array(e.v); e.f = new Uint32Array(e.f); return e; }));   // the shape the kernel and the fold take: JSON carries a float32 exactly, as a double
      console.log(TAG + ' §GEOM-ASSETS restored meshes=' + r[0].values.length);
    },

    async _foldUpto(upto, opts) {
      this._registerStoredGeometry();   // §L35
      const ops = this._geomOps();
      const n = upto == null ? ops.length : Math.max(0, Math.min(upto, ops.length));
      this._cursor = n;
      return window.Bonsai.foldChainToScene(ops.slice(0, n), opts);
    },

    // §RELOAD-FOLD (bim-ootb prompts/SPEC_INCREMENTAL_FOLD.md §6 — Witness: W-RELOAD-FOLD): the real meshes the log's inserts name that this page
    // has not registered (a resident's meshes arrive with its geo db, AFTER the saved log is loaded). {named, missing, fids}.
    _missingGeometry(ops) {
      const L = window.Bonsai && window.Bonsai.library, named = new Set(), miss = new Set(); let fids = 0;
      for (const o of ops) {
        if (o.op_type !== 'GEOM_INSERT') continue;
        const P = typeof o.parameters === 'string' ? JSON.parse(o.parameters) : o.parameters;
        if (!P || !P.realGeomHash || P.anchorOnly) continue;
        named.add(P.realGeomHash);
        if (!(L && L.hasRealGeometry && L.hasRealGeometry(P.realGeomHash))) { miss.add(P.realGeomHash); fids++; }
      }
      return { named: named.size, missing: miss.size, fids };
    },
    // A LOAD fold (restore / reload / importBytes / setModelKey): the bytes just came from storage or a file. It never rejects its caller —
    // the Open chain that fetches the geometry and re-folds runs AFTER it (setModelKey(...).then), so a throw here left the building undrawn.
    // The kernel builds what it can ({load:true}: a worker failure is logged and the host path still drawn; a missing mesh stays refused).
    async _loadFold(upto, why) {
      this._registerStoredGeometry();   // §L35: a log that carries its meshes registers them first
      const ops = this._geomOps(), n = upto == null ? ops.length : Math.max(0, Math.min(upto, ops.length));
      const m = this._missingGeometry(ops.slice(0, n));
      console.log(TAG + ' §RELOAD-FOLD why=' + why + ' key=' + this._KEY + ' ops=' + n + ' named=' + m.named + ' missing=' + m.missing + ' fids=' + m.fids +
        (m.missing ? ' (not drawn until their geometry registers — never a box)' : ''));
      let res;
      try { const r = await this._foldUpto(upto, { load: true }); res = Object.assign({}, r, { missing: m.missing }); }
      catch (e) {
        console.error(TAG + ' §RELOAD-FOLD fold-fail why=' + why + ' key=' + this._KEY + ' ' + ((e && e.message) || e) + ' (the log is kept; the next fold retries)');
        res = { solids: 0, triangleCount: 0, failed: String((e && e.message) || e), missing: m.missing };
      }
      // §6.4 (SPEC_INCREMENTAL_FOLD.md — Witness: W-DXF-RELOAD-DOUBLE O): the load never rejects, so its OUTCOME is data its caller reads
      // (the boot restore states a model it could not rebuild, §L35) — one owner for every load path
      const reason = res.workerFail || res.failed || null;
      this.lastLoad = { why, ops: n, missing: m.missing, fids: m.fids, workerFail: res.workerFail || null, failed: res.failed || null, reason };
      console.log(TAG + ' §RELOAD-FOLD outcome why=' + why + ' ok=' + !reason + (reason ? ' reason=' + reason : ''));
      return res;
    },
    // §RELOAD-FOLD (§6.2 item 4, §L35 for residents): the bytes of a Native .db that carries the registered real mesh of every insert its log
    // names (geom_assets), so the file folds in a page that never opened the building. Written into a COPY of the exported bytes: the live
    // op-log (and so its autosave) is not grown. Returns {bytes, stored}; stored = 0 → the bytes are returned unchanged.
    withNamedGeometry(bytes) {
      const L = window.Bonsai && window.Bonsai.library, SQL = window.SQL;
      if (!bytes || !L || !L.realGeometryEntry || !SQL || !SQL.Database) return { bytes, stored: 0 };
      const db = new SQL.Database(bytes);
      try {
        let have = new Set();
        try { const r = db.exec('SELECT hash FROM geom_assets'); if (r.length) have = new Set(r[0].values.map(v => v[0])); } catch (e) { }
        const want = new Set();
        const r = db.exec("SELECT parameters FROM kernel_ops WHERE op_type='GEOM_INSERT'");
        if (r.length) r[0].values.forEach(v => { try { const P = JSON.parse(v[0]); if (P && P.realGeomHash && !P.anchorOnly && !have.has(P.realGeomHash)) want.add(P.realGeomHash); } catch (e) { } });
        const entries = []; want.forEach(h => { const e = L.realGeometryEntry(h); if (e) entries.push(e); });
        if (!entries.length) return { bytes, stored: 0 };
        const prev = this.db; this.db = db;   // storeRealGeometry writes this.db: point it at the copy for this one call
        let n = 0; try { n = this.storeRealGeometry(entries); } finally { this.db = prev; }
        return { bytes: db.export(), stored: n };
      } finally { db.close(); }
    },

    // Commit a feature as a SIGNED op-group into the kernel_ops chain, verify, then fold the log to scene.
    async commit(op, opts) {
      const db = await this._ensureDb();
      this._refuseIfBroken();
      const baseTs = 1700000000000 + this._n * 1000;          // deterministic ts (no Date.now → replay-stable)
      const gid = 'geom-grp-' + (++this._n);
      const C0 = this._rowsFresh(db) ? this._rows : null;     // §COMMIT-TAIL: the kept read, if current before this write
      const res = await window.KernelOps.commitGroup(db, [{ op_type: op.op_type, params: op.parameters }], { gid, baseTs });
      if (!res.committed) throw new Error('commitGroup rejected: ' + res.reason);
      // §OUTLINER-STALL: bring the _geomOps() read up to date RIGHT HERE, at the actual DB write — this.db is a mutable SQL.js Database
      // mutated IN PLACE, and the _foldUpto()/this.length calls below run BEFORE _emit(). §COMMIT-TAIL: append, not re-read.
      this._rowsAfterInsert(db, C0);
      const rowId = res.ids[res.ids.length - 1];
      const v = await this._verifyAfterCommit(db);            // §2 V-INCR: only the rows added since the last verified point
      const signed = this._signedCount(db);                   // §COMMIT-TAIL: kept with the read, not a 35k-row COUNT per commit
      this._lastTip = v.tip;
      // OPTIMISTIC APPEND (responsiveness): a LEAF feature (extrude/sweep/poly — not a GEOM_CUT, which mutates
      // a parent in place) renders by authoring ONLY the new op and appending its mesh — O(1) — instead of
      // clearing the group and re-folding EVERY feature through occt (O(N), the felt lag). The fold is
      // deterministic so the optimistic mesh == the eventual chain-fold mesh (no flicker); any later scrub/cut
      // reconciles to the authoritative foldChainToScene. Full incremental regen = the op_hash-cache card.
      let r;
      // LEAF ops (extrude/sweep/loft) build a fresh solid → O(1) optimistic append. Everything else (GEOM_CUT,
      // GEOM_FILLET, GEOM_GRID_MOVE) MUTATES prior solids in the fold → must take the authoritative re-fold.
      // GEOM_LOFT (prompts/BONSAI_LOFT_SPEC.md): the wires ARE the payload — no `parent` reference, exactly
      // GEOM_SWEEP's shape (a fresh self-contained solid from its own parameters), NOT GEOM_CUT/GEOM_FILLET/
      // GEOM_ARRAY's shape (which all resolve+mutate/replace a referenced prior feature). Decided explicitly,
      // not defaulted — checked against buildSolids()'s branching in bonsai_kernel_worker.js, where GEOM_LOFT
      // falls into the same terminal `else` (applyFeature) branch as GEOM_SWEEP, not the parent-lookup branches.
      // Tier 1 (§GAP-TO-COMPETITIVE, prompts/BONSAI_KERNEL_RESEARCH.md): GEOM_REVOLVE joins this LEAF set for
      // the SAME reason as GEOM_LOFT — its profile+axis+angle payload builds a fresh self-contained solid with
      // NO `parent` reference (checked against bonsai_kernel_worker.js applyFeature(), the terminal-else branch).
      // GEOM_SHELL/GEOM_OFFSET/GEOM_FILLET_VARIABLE/GEOM_CHAMFER_DIST_ANGLE/GEOM_DRAFT are DELIBERATELY
      // EXCLUDED — each references a `parent` and MUTATES that solid in place (same class as GEOM_CUT/
      // GEOM_FILLET, checked against the same file's buildSolids() parent-lookup branches for each), so they
      // must take the authoritative re-fold like GEOM_CUT/GEOM_FILLET do, not the optimistic leaf append.
      const LEAF = op.op_type === 'GEOM_EXTRUDE' || op.op_type === 'GEOM_EXTRUDE_POLY' || op.op_type === 'GEOM_SWEEP' || op.op_type === 'GEOM_LOFT' || op.op_type === 'GEOM_REVOLVE' || op.op_type === 'GEOM_WALL' || op.op_type === 'GEOM_SLAB' || op.op_type === 'GEOM_ROOF' || op.op_type === 'GEOM_COLUMN' || op.op_type === 'GEOM_BEAM' || op.op_type === 'GEOM_STAIR';   // §WALL: a drawn wall is a self-contained leaf (no parent); §SLAB/§ROOF likewise
      if (!LEAF) {
        r = await this._foldUpto();                              // mutates a referenced solid → authoritative re-fold
      } else {
        const ad = await window.Bonsai.author({ id: rowId, op_type: op.op_type, parameters: op.parameters }, { color: opts && opts.color, featureId: rowId });
        this._cursor = this.length;                              // history cursor advances to the new tip
        r = { solids: this._cursor, triangleCount: ad.triangleCount, appended: true };
      }
      this._emit();
      this._scheduleIdleVerify();
      console.log(TAG + ' commit rowId=' + rowId + ' op=' + op.op_type +
        (op.parameters && op.parameters.parent != null ? ' parent=' + op.parameters.parent : '') +
        ' verify=' + v.ok + ' tip=' + (v.tip || '').slice(0, 12) + ' signed=' + signed + ' tris=' + r.triangleCount);
      return { id: rowId, verify: v.ok, tip: v.tip, signed, ...r };
    },

    // §P8 (RESUME_MODELLER_POLISH_BATCH.md — Witness: W-GESTURE-UNDO): commit ONE user gesture that lands as
    // SEVERAL ops (grid-stretch + its induced rider moves) as ONE signed group under a 'gesture-grp-*' gid, so
    // undo()/redo() treat it as one step (see the gesture-aware branches below). Mirrors commit() exactly
    // (same deterministic baseTs band, same verify + authoritative re-fold + emit); the ONLY difference is N
    // ops share the gid. opsArray = [{op_type, params}, …] in commit order.
    async commitGesture(opsArray) {
      const db = await this._ensureDb();
      if (!opsArray || !opsArray.length) return { ids: [], verify: true };
      this._refuseIfBroken();
      const baseTs = 1700000000000 + this._n * 1000;
      const gid = 'gesture-grp-' + (++this._n);
      const C0 = this._rowsFresh(db) ? this._rows : null;     // §COMMIT-TAIL
      const res = await window.KernelOps.commitGroup(db, opsArray, { gid, baseTs });
      if (!res.committed) throw new Error('commitGroup rejected: ' + res.reason);
      this._rowsAfterInsert(db, C0);                           // §OUTLINER-STALL / §COMMIT-TAIL: see commit()
      const v = await this._verifyAfterCommit(db);             // §2 V-INCR
      this._lastTip = v.tip;
      const r = await this._foldUpto();                        // a gesture mutates prior solids → authoritative re-fold
      this._emit();
      this._scheduleIdleVerify();
      console.log(TAG + ' commitGesture gid=' + gid + ' ops=' + res.ids.length + ' verify=' + v.ok + ' tip=' + (v.tip || '').slice(0, 12));
      return { ids: res.ids, id: res.ids[res.ids.length - 1], gid, verify: v.ok, tip: v.tip, ...r };
    },

    // §ARC-1 (RESUME_ARC_EDITABLE_SUBSTRATE.md): seed a BATCH of RECOVERED building ops (each carrying its real
    // IFC guid as output_guid) as ONE signed group — the editable-ARC substrate. Mirrors commit() (verify +
    // persist + fold) but writes N ops + their guids at once. IDEMPOTENT by gid ('arcseed-<building>') so
    // re-opening a building never double-seeds. opsArray = [{op_type:'GEOM_INSERT', params, outputGuid}, …].
    // Returns {ids, idempotent}: ids[i] == the kernel_ops row id == featureId of ops[i] (the bridge anchor).
    // opts.verify (default true — UNCHANGED behaviour for every existing caller, incl. modeller.html's
    // disc-walk trunk commit): §LOD400-STALL — KernelOps.verifyChain() re-derives sha256(prev|canonical(op))
    // (+ re-checks the signature) for EVERY row in the log, INCLUDING the rows commitGroup+sealFrom just
    // staged/sealed moments earlier with the exact same deterministic function — for a big seed (Terminal:
    // 35,552 ops) that's a fully redundant 3rd hash pass (see kernel_ops.js commitGroup/sealFrom comments),
    // ~half the total wall-clock. commitGroup's own returned {committed,sealed,tip} already proves the group
    // inserted atomically and chained correctly — enough for the ARC-seed path (str_walker_outliner.js), which
    // always seeds into a FRESH mo_<building> instance (nothing "pre-existing" to lose coverage on). Opt-in
    // per call site, not a global default change — any other caller keeps the full check unless it explicitly
    // asks not to.
    async commitSeedGroup(opsArray, gid, opts) {
      opts = opts || {};
      const db = await this._ensureDb();
      if (!opsArray.length) return { ids: [], idempotent: false };
      this._refuseIfBroken();
      const baseTs = 1700000000000;                           // fixed → deterministic seed-row timestamps (replay-stable)
      const C0 = this._rowsFresh(db) ? this._rows : null;     // §COMMIT-TAIL
      const res = await window.KernelOps.commitGroup(db, opsArray, { gid, baseTs });
      if (!res.committed) throw new Error('commitSeedGroup rejected: ' + res.reason);
      this._rowsAfterInsert(db, C0);   // §OUTLINER-STALL / §COMMIT-TAIL: see commit() — must precede _foldUpto() below
      if (!res.idempotent) this._n = Math.max(this._n, res.ids.length);   // push future geom-grp gids past the seed
      const doVerify = opts.verify !== false;
      const v = doVerify ? await this._verifyAfterCommit(db) : { ok: res.committed, tip: res.tip, skipped: true };   // §2 V-INCR
      this._lastTip = v.tip;
      if (opts.fold !== false) await this._foldUpto();        // redraw the chain → the seeded boxes appear, gizmo-ready (fold: false = more of the same building follows at once)
      this._emit();                                           // persist mo_<building> + notify (autosave)
      if (doVerify) this._scheduleIdleVerify();
      console.log(TAG + ' commitSeedGroup gid=' + gid + ' ops=' + res.ids.length + ' verify=' + (doVerify ? v.ok : 'SKIPPED(trusted commitGroup, tip=' + String(v.tip).slice(0, 12) + '…)') + ' idempotent=' + !!res.idempotent);
      return { ids: res.ids, idempotent: !!res.idempotent };
    },

    // History scrubber: fold the first `upto` GEOM rows of the verified log. Deterministic prefix replay.
    async scrubTo(upto) {
      const r = await this._foldUpto(upto);
      console.log(TAG + ' scrub upto=' + this._cursor + '/' + this.length + ' solids=' + r.solids + ' tris=' + r.triangleCount);
      return r;
    },

    async verify() { return window.KernelOps.verifyChain(this.db); },

    // ---- EDIT (operability): soft-delete / undo / redo by toggling the kernel_ops `undone` flag. `undone`
    // is NOT part of the signed payload (verifyChain never reads it), so the append-only chain stays valid and
    // every "edit" is reversible — features are hidden/shown, never rewritten. Invariant kept: never leave an
    // ACTIVE child (GEOM_CUT/FILLET/…) whose referenced parent is undone (that would break the fold).
    // §COMMIT-TAIL: from the kept read (_rowsGet), fresh records per call — undo / redo / deletePlan read them as a snapshot
    _allGeom() {
      return this._rowsGet().all.map(r => ({ id: r.id, op_type: r.op.op_type, parent: r.op.parent, undone: r.undone, gid: r.gid, p: r.op.parameters }));
    },
    // §P8 (RESUME_MODELLER_POLISH_BATCH.md — Witness: W-GESTURE-UNDO): ONLY a 'gesture-grp-*' gid undoes/
    // redoes as one unit — one user gesture, one Ctrl+Z. Every other gid keeps the one-row behaviour: the
    // 'arcseed-*' whole-building group must NEVER mass-undo, 'geom-grp-*' singles are one row anyway.
    _isGestureGid(gid) { return typeof gid === 'string' && gid.indexOf('gesture-grp-') === 0; },
    _isSeedGid(gid) { return /^(arcseed|strseed|strwalk|heldseed)-/.test(String(gid || '')); },   // rows that ARE the opened building
    // §OUTLINER-STALL: the other real mutation primitive (delete/undo/redo all funnel through this) — invalidate
    // here too, same reason as commit()/commitSeedGroup(): this.db is mutated in place, cache must clear at the
    // write, not deferred to _emit() (which runs after the callers' own _foldUpto()).
    // §COMMIT-TAIL: the kept read flips the same flags (no re-read)
    _setUndone(ids, val) {
      if (!ids.length) return;
      const db = this.db, C0 = this._rowsFresh(db) ? this._rows : null;
      db.run("UPDATE kernel_ops SET undone=" + (val ? 1 : 0) + " WHERE id IN (" + ids.join(',') + ")");
      this._rowsAfterFlip(db, C0, ids, val);
    },

    // §DELETE-HOST (prompts/SPEC_INCREMENTAL_FOLD.md §7 — Witness: W-DELETE-HOST; owner 2026-12-12 "Go with the crowd"): what deleting
    // these features undoes, read without writing. A deleted host takes what rides it (Bonsai.relations.rideClosure — the ONE relation
    // source, never re-derived here) and every deleted feature takes its own hole: the GEOM_CUT tied to it (P.slide.fillingFid), the cut
    // its link row names (index().viaOf), the seeded opening element its pair names (pairs[].opening → the §ARC-1 bridge). Rows = each
    // feature's creating row + every active row whose parent is that feature (today's rule, per feature) + each hole cut + every active
    // row naming that cut (P.cutId: cut-move / cut-resize), so no active cut-move names an undone cut. No relation index → today's rows.
    deletePlan(fidOrFids) {
      const sel = [].concat(fidOrFids).filter(f => f != null);
      const out = { selected: sel, fillings: [], holes: [], openings: [], rows: [] };
      if (!this.db || !sel.length) return out;
      // §COMMIT-TAIL: one pass, each row's id stringified once (Terminal: 35k active rows, the plan ran ~100 ms twice per delete)
      const S = String, active = [], creating = new Set(), activeIds = new Set();
      for (const o of this._allGeom()) { if (o.undone) continue; o._s = S(o.id); active.push(o); activeIds.add(o._s); if (o.parent == null) creating.add(o._s); }
      const R = window.Bonsai && window.Bonsai.relations, idx = R && R.index ? R.index() : null, fbg = window.__arcFidByGuid || null;
      const feats = new Set(sel.map(S));
      sel.forEach(s => (R && R.rideClosure ? R.rideClosure(s) : []).forEach(k => { if (creating.has(S(k)) && !feats.has(S(k))) { feats.add(S(k)); out.fillings.push(k); } }));
      const cuts = new Set(), tieOf = c => !c.p ? null : c.p.stair != null ? c.p.stair : c.p.slide ? c.p.slide.fillingFid : null, tied = active.filter(o => o.op_type === 'GEOM_CUT' && tieOf(o) != null);   // §STAIR-HOLE (SPEC_STAIRS.md §3a): a stair takes its holes
      const isActive = id => activeIds.has(S(id));   // §COMMIT-TAIL: a set, not a scan per lookup
      Array.from(feats).forEach(f => {
        tied.forEach(c => { if (S(tieOf(c)) === f) cuts.add(S(c.id)); });
        const via = idx && idx.viaOf ? idx.viaOf[f] : null;
        if (via != null && isActive(via)) cuts.add(S(via));
        if (idx && idx.pairs && fbg) idx.pairs.forEach(p => {
          if (S(p.child) !== f || p.opening == null) return;
          const of = fbg[p.opening];
          if (of != null && creating.has(S(of)) && S(of) !== S(p.host) && !feats.has(S(of))) { feats.add(S(of)); out.openings.push(of); }
        });
      });
      out.holes = active.filter(o => cuts.has(o._s)).map(o => o.id);
      const rows = new Set(sel);
      active.forEach(o => {
        if (feats.has(o._s) && creating.has(o._s)) rows.add(o.id);
        else if (o.parent != null && feats.has(S(o.parent))) rows.add(o.id);
        else if (cuts.has(o._s) || (o.p && o.p.cutId != null && cuts.has(S(o.p.cutId)))) rows.add(o.id);
      });
      out.rows = sel.concat(Array.from(rows).filter(id => sel.indexOf(id) < 0).sort((a, b) => a - b));
      return out;
    },
    // Delete feature(s) — soft, reversible (one history node, modeller_history.js GEOM_DELETE). §DELETE-HOST: a host takes its fillings
    // and their holes; a door / window takes its own hole; anything else undoes exactly the rows it did before (itself + its children).
    async deleteFeature(fidOrFids) {
      if (!this.db) return { deleted: [] };
      const plan = this.deletePlan(fidOrFids), ids = plan.rows;
      this._setUndone(ids, 1);
      await this._foldUpto(); this._emit();
      const kids = ids.filter(id => plan.selected.indexOf(id) < 0);
      console.log(TAG + ' delete feature=' + plan.selected.join(',') + (kids.length ? ' +kids[' + kids + ']' : '') + ' active=' + this.length);
      if (plan.fillings.length || plan.holes.length || plan.openings.length) console.log('§DELETE-HOST feature=' + plan.selected.join(',') + ' fillings=[' + plan.fillings + '] holes=[' + plan.holes +
        '] openings=[' + plan.openings + '] rows=' + ids.length + ' (one undo step)');
      return { deleted: ids, fillings: plan.fillings, holes: plan.holes, openings: plan.openings };
    },
    // §MHIST-ROWS (modeller_history.js): id-TARGETED flip of EXACTLY these rows, same fold+emit tail as delete/undo/redo.
    // Required because redo() is NOT the inverse of deleteFeature(): both leave `undone=1` and redo() picks the LOWEST-id
    // undone row — delete A(1) then B(2), reverse B ⇒ redo() brings back A. The history tree records each node's rows at
    // push time and replays them here; undo()/redo() (boundary walk) stay untouched for nodes that recorded none.
    async setUndone(ids, val) {
      if (!this.db || !ids || !ids.length) return val ? { undone: null } : { redone: null };
      this._setUndone(ids, val ? 1 : 0);
      await this._foldUpto(); this._emit();
      console.log(TAG + ' setUndone=' + (val ? 1 : 0) + ' ids=[' + ids + '] active=' + this.length);
      const group = ids.length > 1 ? ids.slice() : undefined;
      return val ? { undone: ids[0], group } : { redone: ids[0], group };
    },
    // Undo = soft-delete the most-recent ACTIVE feature (LIFO; newest has no active dependents).
    // §P8: if the top row belongs to a gesture group, the WHOLE group undoes together (one gesture = one Ctrl+Z —
    // a grid-stretch's induced rider moves revert with the stretch, never a half-reverted gesture).
    async undo() {
      if (!this.db) return { undone: null };
      // §MEP-REROUTE-SIGN: rows a re-route added or superseded are owned by the history node they ride (id-targeted
      // setUndone) — the boundary walk must never pop or resurrect them. Empty set (no re-route yet) = unchanged pick.
      const own = this._treeOwned;
      // the opened building itself is not an edit, wherever its rows stand: a part of the file taken hold of AFTER an edit (§RVT-SERVICE-HELD, `heldseed-`) must not shut that edit off
      const active = this._allGeom().filter(o => !o.undone && !(own && own.has(o.id)) && !this._isSeedGid(o.gid));
      if (!active.length) return { undone: null };   // nothing left to take back
      const topRow = active[active.length - 1], top = topRow.id;
      const ids = this._isGestureGid(topRow.gid) ? active.filter(o => o.gid === topRow.gid).map(o => o.id) : [top];
      this._setUndone(ids, 1);
      await this._foldUpto(); this._emit();
      console.log(TAG + ' undo id=' + top + (ids.length > 1 ? ' §GESTURE-UNDO group=' + topRow.gid + ' rows=' + ids.length : '') + ' active=' + this.length);
      return { undone: top, group: ids.length > 1 ? ids : undefined };
    },
    // Redo = reactivate the EARLIEST-undone feature (LIFO: the row closest to the active boundary — the
    // one undo() removed MOST RECENTLY), walking UP any undone ancestor chain (keep the invariant).
    // §P8: a gesture group reactivates whole (mirror of the group undo above), each member still ancestor-walked.
    // §MODELLER_REDO_ORDER (MODELLER_GIT_FAITHFUL_HISTORY.md Phase 1): was `undoneRows[undoneRows.length-1]`
    // — the HIGHEST-id undone row ("most recently created"), which is the OPPOSITE of correct LIFO redo and
    // diverged from the proven invariant both `viewer/kernel_ops.js redoOp` and `erp/kernel_ops.js redoOp`
    // already use (`ORDER BY id ASC LIMIT 1` = lowest-id undone first). Confirmed by trace: rows 1,2,3 active,
    // undo() twice → undone={2,3} in that order; correct redo() must reactivate 2 first (it was undone LAST,
    // i.e. it sits nearest the active/undone boundary), not 3. The old code picked 3 first — wrong order even
    // with zero forking involved, and the root enabler of a later fork silently resurrecting alongside a
    // diverged edit once a tree layer is added on top (see file header WHY #3/#4).
    async redo() {
      if (!this.db) return { redone: null };
      const own = this._treeOwned;   // §MEP-REROUTE-SIGN: see undo()
      const tu = this._treeUndone;   // §UNDO-RESURRECT: rows a history node left undone — only that node re-applies them
      const all = this._allGeom(); const undoneRows = all.filter(o => o.undone && !(own && own.has(o.id)) && !(tu && tu.has(o.id)));
      if (!undoneRows.length) return { redone: null };
      const byId = new Map(all.map(o => [o.id, o]));
      const topRow = undoneRows[0], top = topRow.id;
      const seeds = this._isGestureGid(topRow.gid) ? undoneRows.filter(o => o.gid === topRow.gid) : [topRow];
      const on = [];
      seeds.forEach(s => { let cur = s; while (cur && cur.undone && on.indexOf(cur.id) < 0) { on.push(cur.id); cur = cur.parent != null ? byId.get(cur.parent) : null; } });
      this._setUndone(on, 0);
      await this._foldUpto(); this._emit();
      console.log(TAG + ' redo id=' + top + (seeds.length > 1 ? ' §GESTURE-REDO group=' + topRow.gid + ' rows=' + seeds.length : (on.length > 1 ? ' +ancestors' : '')) + ' active=' + this.length);
      return { redone: top, group: seeds.length > 1 ? seeds.map(s => s.id) : undefined };
    },

    // W-BONSAI-MOVE: net translation applied to a feature by its ACTIVE GEOM_MOVE rows (parent===id). Read-only,
    // used by the Outliner so a moved insert's row shows the new grid ref (its signed GEOM_INSERT.placement is
    // never rewritten — the move is a separate signed row, a pure fold override like LOD).
    // §COMMIT-TAIL (SPEC_INCREMENTAL_FOLD.md §8): the per-parent sums are built once per active list (the Outliner asks once per row; each
    // ask scanned every op — Terminal: 35k ops × the Components rows, per paint). Same sums, same order of addition.
    moveDeltaFor(id) {
      const o = { dx: 0, dy: 0, dz: 0 };
      if (!this.db) return o;
      const ops = this._geomOps();
      if (!this._mvMemo || this._mvMemo.ops !== ops) {
        const by = new Map();
        for (const op of ops) if (op.op_type === 'GEOM_MOVE') { const p = op.parameters, a = by.get(op.parent) || by.set(op.parent, { dx: 0, dy: 0, dz: 0 }).get(op.parent); a.dx += p.dx || 0; a.dy += p.dy || 0; a.dz += p.dz || 0; }
        this._mvMemo = { ops, by };
      }
      const a = this._mvMemo.by.get(id);
      if (a) { o.dx = a.dx; o.dy = a.dy; o.dz = a.dz; }
      return o;
    },

    // Tamper test (W-SIGN in-viewer): mutate a committed parameter behind the chain's back → verify must fail.
    async tamperFirstGeom() {
      const r = this.db.exec("SELECT id FROM kernel_ops WHERE " + GEOM + " ORDER BY id LIMIT 1");
      if (!r.length) return { ok: true };
      const id = r[0].values[0][0];
      DictSave.update(this.db, 'kernel_ops', { parameters: JSON.stringify({ tampered: true }) }, { id: id });
      return window.KernelOps.verifyChain(this.db);
    }
  };

  window.Bonsai = window.Bonsai || {};
  window.Bonsai.oplog = OpLog;
  console.log(TAG + ' module loaded (signed kernel_ops chain)');
})();
