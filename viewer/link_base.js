// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// link_base.js: a link that names the very model it speaks of, opened on any device. Nothing opens, and nothing is lit, on another version of that model: the app says so and asks.
// Spec: bim-compiler prompts/datacentre_cabling.md §B10 (P3, P4) and §B9 (K6, K7). Witness: viewer/tests/witness_link_base.js (W-LINK-BASE). READ THE LOG: §LINK_BASE held= / ask= / answer= / kept= / refused=
// THE ADDRESS  viewer.html?find=<the line's key>&dbhash=<SHA-256 of the model file, hex>&dbname=<the model's plain name>[&db=<its web address, when it has one>]
//   the identity of a model file = the SHA-256 of its bytes, by the one maker of it (common/file_store.js sha256Hex)
// LOADED by viewer/main.js before the model is, and only for such a link. Before the person's yes not one byte of a model is fetched. The app asks, the person answers; nobody types a code or an address.
(function () {
  'use strict';
  function t(k, d) { return (typeof _TRL !== 'undefined' && _TRL[k]) || d; }

  /** @returns {Promise<boolean>} true = the model this device holds is the one the link names, and A.DB_URL is set to it; false = it is not, the page stays empty and asks. */
  window.LinkBase = { enter: async function (A) {
    var q = new URLSearchParams(location.search), want = String(q.get('dbhash') || '').toLowerCase(), web = q.get('db') || '', own = !web || web.indexOf('import://') === 0;
    var name = q.get('dbname') || decodeURIComponent(web.split('?')[0].split('/').pop() || '') || t('ui_link_model', 'the model'), stem = name.replace(/\.(db|sqlite)$/i, '');
    var url = own ? (web || window.ImportKey.importUrl(stem + '.db', 'monolith')) : web, key = own ? url : window.DbResolve.cacheKey(url, A.PROD_BASE);

    // what this device holds under that name: its identity is the one it ARRIVED with (kept beside it), for the Viewer's own saves into the file make it no other model. Saved into, and never seen arriving = nobody can vouch for it
    var held = await A._checkCache(url), rec = held ? await A._cacheRecord(key) : null, id = !held ? null : rec && rec.base ? rec.base : rec && rec.edited ? 'unknown' : await window.FileStore.sha256Hex(held);
    console.log('§LINK_BASE held=' + (held ? 1 : 0) + ' same=' + (id === want ? 1 : 0) + ' on_web=' + (own ? 0 : 1));
    if (id === want) {
      await A._cacheRecordPut(key, { base: want });
      if (own && !web) { location.replace(location.href + '&db=' + encodeURIComponent(url) + '&lib=' + encodeURIComponent(url)); return new Promise(function () {}); }      // the same link, now with the place this device keeps the model at
      A._linkKept = key; A.DB_URL = url; return true;
    }
    A.DB_URL = ''; A.BLANK_MODE = true; ask(); return false;

    function card(lines, buttons) {
      var d = document.getElementById('link-base'); if (!d) { d = document.createElement('div'); d.id = 'link-base'; d.setAttribute('role', 'dialog'); document.body.appendChild(d);
        d.style.cssText = 'position:fixed;left:8px;right:8px;top:30%;margin:auto;max-width:460px;z-index:1200;box-sizing:border-box;padding:16px;border-radius:12px;background:#1e2530;color:#fff;font:500 17px/1.45 sans-serif;box-shadow:0 4px 24px rgba(0,0,0,.6)'; }
      d.innerHTML = ''; lines.forEach(function (x, i) { var p = document.createElement('div'); p.textContent = x; if (i === lines.length - 1 && buttons.length) p.style.cssText = 'margin-top:8px;font-weight:700'; d.appendChild(p); });
      var b = document.createElement('div'); b.style.cssText = 'display:flex;gap:8px;margin-top:12px'; d.appendChild(b);
      buttons.forEach(function (x) { var e = document.createElement('button'); e.type = 'button'; e.id = x[0]; e.textContent = x[1]; e.onclick = x[2]; e.style.cssText = 'flex:1;min-height:48px;border:0;border-radius:10px;font:600 17px sans-serif;cursor:pointer;' + (x[3] ? 'background:#ff9100;color:#000' : 'background:#2c3a4a;color:#fff'); b.appendChild(e); });
    }
    function no() { console.log('§LINK_BASE answer=no'); A._linkFile = null; card([t('ui_link_no', 'Nothing was changed. Without that model this line cannot be shown.')], []); }
    function ask(first) {
      var lines = [first || (held ? t('ui_link_other', 'This device holds another version of {name}.') : t('ui_link_none', 'This device does not hold {name} yet.')).replace('{name}', stem)];
      console.log('§LINK_BASE ask=' + (own ? 'file' : 'fetch') + ' held=' + (held ? 'other' : 'none'));
      if (!own) return card(lines.concat([held ? t('ui_link_fetch', 'A newer model is needed. Fetch it now?') : t('ui_link_fetch_first', 'The model is needed. Fetch it now?')]), [['link-base-yes', t('ui_yes', 'Yes'), yes, true], ['link-base-no', t('ui_no', 'No'), no]]);
      A._linkFile = opened;      // what the file control opens comes here first (viewer/scene.js _openDbBytes)
      card(lines.concat([t('ui_link_file', 'Ask the person who sent this link for the model\'s file, and save it on this device. Is it saved? Then open it here.')]), [['link-base-open', t('ui_link_open', 'Yes, open the file'), function () { A.openModelDb(); }, true], ['link-base-no', t('ui_no', 'No'), no]]);
    }
    async function yes() {
      console.log('§LINK_BASE answer=yes'); card([t('ui_link_fetching', 'Fetching {name} …').replace('{name}', stem)], []);
      var bytes = null; try { var r = await fetch(url), retry = !r.ok && window.DbResolve.ociRetryUrl(url, A.PROD_BASE); if (retry) r = await fetch(retry); if (r.ok) bytes = await r.arrayBuffer(); } catch (e) { console.log('§LINK_BASE fetch err=' + e.message); }
      if (!bytes) return ask(t('ui_link_unreached', 'The model could not be fetched.'));
      if (await window.FileStore.sha256Hex(bytes) !== want) { console.log('§LINK_BASE refused=web'); return card([t('ui_link_web_other', 'The model at that address is another version than the one this link names. Nothing was changed.')], []); }
      await keep(bytes);
    }
    // a file the person opened: only the one the link names is kept, whatever a chat app has called it
    async function opened(fileName, bytes) {
      if (await window.FileStore.sha256Hex(bytes) !== want) { console.log('§LINK_BASE refused=file'); return ask(t('ui_link_file_other', 'That file is not the version this link names. It was not opened.')); }
      await keep(bytes);
    }
    async function keep(bytes) {
      var ok = await A.keepModel(key, bytes, { base: want }); console.log('§LINK_BASE kept=' + (ok ? 1 : 0) + ' bytes=' + bytes.byteLength);
      if (ok) location.reload(); else card([t('ui_link_nokeep', 'This device could not keep the model: not enough room.')], []);
    }
  } };
})();
