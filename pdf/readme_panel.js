// Copyright (c) 2025-2026 Redhuan D. Oon. SPDX-License-Identifier: MIT
// pdf/readme_panel.js - the README button's panel (bim-compiler prompts/SHEET_FRONT_DOOR.md section 44).
// ONE source: the text shown is pdf/README.md, the same file GitHub shows; this file holds no words of it, only a small markdown reader of our own
// (headings, paragraphs, bullet and numbered lists that nest, fenced code, inline code, bold, links) - no library. Works with the network off:
// pdf/sw.js precaches README.md and this file; a page with no service worker of its own (Sheet history) keeps the README text in the browser's Cache
// Storage the first time it is read, and falls back to that copy when the network answers nothing. Nothing is sent anywhere.
// Used by pdf/index.html and erp/sheet_addin/history.html (a button with the id b-readme is all a page needs); NOT by the ERP (the ERP is the legacy twin in look and feel: CLAUDE.md TWIN CARDINAL RULE).
// Logs: §README-OPEN (where the text came from, how long), §README-CLOSE (where the focus went back to).
(function (root) {
  'use strict';

  // ---- the markdown reader (pure; also run by node in witness_readme.js) ----
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function safeUrl(u) { return /^[a-z][a-z0-9+.-]*:/i.test(u) && !/^https?:/i.test(u) ? '#' : u; }   // a link is http(s) or a path; javascript:, data: and the like become '#'
  var INLINE_SRC = '`([^`\\n]+)`|\\[([^\\]\\n]+)\\]\\(([^)\\s]+)\\)|<(https?://[^>\\s]+)>|\\*\\*([^*\\n]+)\\*\\*';
  function inline(s) {
    var out = '', last = 0, m, re = new RegExp(INLINE_SRC, 'g');   // a fresh regex per call: a bold or link text is read by a nested call
    while ((m = re.exec(s))) {
      out += esc(s.slice(last, m.index)); last = re.lastIndex;
      if (m[1] !== undefined) out += '<code>' + esc(m[1]) + '</code>';
      else if (m[2] !== undefined) out += '<a href="' + esc(safeUrl(m[3])) + '" target="_blank" rel="noopener noreferrer">' + inline(m[2]) + '</a>';
      else if (m[4] !== undefined) out += '<a href="' + esc(m[4]) + '" target="_blank" rel="noopener noreferrer">' + esc(m[4]) + '</a>';
      else out += '<strong>' + inline(m[5]) + '</strong>';
    }
    return out + esc(s.slice(last));
  }
  var MARK = /^( {0,3})([-*]|\d{1,3}\.)( +)(.*)$/, FENCE = /^ {0,3}```/, HEAD = /^(#{1,4}) +(.*?)\s*#*\s*$/;
  function blocks(lines) {
    var html = '', i = 0, n = lines.length;
    while (i < n) {
      var ln = lines[i], m;
      if (!ln.trim()) { i++; continue; }
      if (FENCE.test(ln)) {
        var code = []; i++;
        while (i < n && !FENCE.test(lines[i])) { code.push(lines[i]); i++; }
        i++; html += '<pre><code>' + esc(code.join('\n')) + '</code></pre>'; continue;
      }
      if ((m = HEAD.exec(ln))) { html += '<h' + m[1].length + '>' + inline(m[2]) + '</h' + m[1].length + '>'; i++; continue; }
      if ((m = MARK.exec(ln))) {
        var ordered = /\d/.test(m[2]), start = ordered ? parseInt(m[2], 10) : 1, items = [];
        while (i < n && (m = MARK.exec(lines[i])) && /\d/.test(m[2]) === ordered) {
          var ci = m[1].length + m[2].length + m[3].length, body = [m[4]]; i++;
          while (i < n) {
            var l2 = lines[i];
            if (!l2.trim()) { var k = i; while (k < n && !lines[k].trim()) k++; if (k < n && /^ */.exec(lines[k])[0].length >= ci) { while (i < k) { body.push(''); i++; } continue; } break; }
            if (/^ */.exec(l2)[0].length >= ci) { body.push(l2.slice(ci)); i++; continue; }
            if (!MARK.test(l2) && !FENCE.test(l2) && !HEAD.test(l2) && body[body.length - 1].trim()) { body.push(l2); i++; continue; }   // a wrapped line of the item
            break;
          }
          items.push(body);
          var j = i; while (j < n && !lines[j].trim()) j++;   // blank lines between items of one list
          if (j < n && (m = MARK.exec(lines[j])) && /\d/.test(m[2]) === ordered) i = j; else break;
        }
        var tag = ordered ? 'ol' : 'ul';
        html += '<' + tag + (ordered && start !== 1 ? ' start="' + start + '"' : '') + '>' + items.map(function (b) {
          var inner = blocks(b); inner = inner.replace(/^<p>([\s\S]*?)<\/p>/, '$1');   // a plain item is not wrapped in a paragraph
          return '<li>' + inner + '</li>';
        }).join('') + '</' + tag + '>';
        continue;
      }
      var para = [ln]; i++;
      while (i < n && lines[i].trim() && !FENCE.test(lines[i]) && !HEAD.test(lines[i]) && !MARK.test(lines[i])) { para.push(lines[i]); i++; }
      html += '<p>' + inline(para.join(' ')) + '</p>';
    }
    return html;
  }
  function render(md) { return blocks(String(md).replace(/\r\n?/g, '\n').split('\n')); }

  var api = { render: render, esc: esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ReadmePanel = api;
  if (typeof document === 'undefined') return;

  // ---- the panel (browser only) ----
  var SELF = document.currentScript && document.currentScript.src, STORE = 'readme-panel-v1';
  var CSS = '.rp-ov{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.45);display:flex;align-items:flex-start;justify-content:center;padding:3vh 12px;overflow:auto}.rp-ov[hidden]{display:none}' +
    '.rp-box{background:var(--rp-bg,var(--panel,var(--card,#fff)));color:var(--rp-ink,var(--ink,var(--fg,#1c2430)));border:1px solid var(--rp-line,var(--line,#d5dae1));border-radius:8px;width:100%;max-width:760px;max-height:94vh;display:flex;flex-direction:column;font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 32px rgba(0,0,0,.35)}' +
    '.rp-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-bottom:1px solid var(--rp-line,var(--line,#d5dae1))}.rp-top b{font-size:15px}' +
    '.rp-top button{font:inherit;color:inherit;background:transparent;border:1px solid var(--rp-line,var(--line,#d5dae1));border-radius:6px;padding:4px 12px;min-height:32px;cursor:pointer;margin:0}.rp-top button:focus-visible,.rp-body a:focus-visible{outline:2px solid var(--rp-accent,var(--accent,#1f6feb));outline-offset:2px}' +
    '.rp-body{overflow:auto;padding:4px 16px 16px;overflow-wrap:anywhere}.rp-body:focus{outline:none}.rp-body h1{font-size:19px;margin:12px 0 8px}.rp-body h2{font-size:16px;margin:18px 0 6px}.rp-body h3,.rp-body h4{font-size:14px;margin:12px 0 4px}' +
    '.rp-body p{margin:0 0 8px}.rp-body ul,.rp-body ol{margin:0 0 8px;padding-left:22px}.rp-body li{margin:2px 0}.rp-body a{color:var(--rp-accent,var(--accent,#1f6feb))}' +
    '.rp-body code{font:12.5px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:rgba(127,127,127,.16);padding:0 4px;border-radius:3px}.rp-body pre{background:rgba(127,127,127,.14);padding:8px 10px;border-radius:6px;overflow:auto;margin:6px 0 10px}.rp-body pre code{background:none;padding:0;white-space:pre}';
  function log(m) { try { console.log('§README-' + m); } catch (e) { /* no console */ } }
  function readmeUrl(opts) { return new URL((opts && opts.src) || 'README.md', SELF || document.baseURI).href; }
  // the text: the network first (the newest), the browser's Cache Storage when the network answers nothing (any cache that holds this URL: pdf/sw.js's too)
  function load(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var copy = r.clone();
      return r.text().then(function (t) {
        try { if (root.caches) caches.open(STORE).then(function (c) { return c.put(url, copy); }).catch(function () {}); } catch (e) { /* no storage */ }
        return { text: t, via: 'network' };
      });
    }).catch(function (err) {
      if (!root.caches) throw err;
      return caches.match(url, { ignoreSearch: true }).then(function (m) { if (!m) throw err; return m.text().then(function (t) { return { text: t, via: 'cache' }; }); });
    });
  }
  function attach(btn, opts) {
    var url = readmeUrl(opts), ov = null, body = null, closeBtn = null, opener = null;
    function build() {
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      ov = document.createElement('div'); ov.className = 'rp-ov'; ov.id = 'readme-panel'; ov.hidden = true;
      ov.innerHTML = '<div class="rp-box" role="dialog" aria-modal="true" aria-labelledby="rp-title"><div class="rp-top"><b id="rp-title">README</b><button type="button" id="rp-close" aria-label="Close the README" title="Close (Esc)">&#10005; Close</button></div><div class="rp-body" id="rp-body" tabindex="-1" aria-live="polite"></div></div>';
      document.body.appendChild(ov); body = ov.querySelector('#rp-body'); closeBtn = ov.querySelector('#rp-close');
      closeBtn.addEventListener('click', close);
      ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    }
    function onKey(e) {
      if (!ov || ov.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === 'Tab') {   // keep Tab inside the panel
        var f = Array.prototype.slice.call(ov.querySelectorAll('button, a[href], [tabindex="0"]')).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1], a = document.activeElement;
        if (e.shiftKey && (a === first || a === body || !ov.contains(a))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (a === last || !ov.contains(a))) { e.preventDefault(); first.focus(); }
      }
    }
    function open() {
      if (!ov) build();
      opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : btn;
      ov.hidden = false; btn.setAttribute('aria-expanded', 'true'); document.addEventListener('keydown', onKey, true);
      var t0 = Date.now();
      body.innerHTML = '<p>Loading...</p>'; closeBtn.focus();
      load(url).then(function (r) {
        body.innerHTML = render(r.text);
        log('OPEN src=' + url.replace(/^.*\/\/[^/]*/, '') + ' via=' + r.via + ' bytes=' + r.text.length + ' ms=' + (Date.now() - t0));
      }, function (err) {
        body.innerHTML = '<p>The README could not be read now (' + esc(String(err && err.message || err)) + '). It is kept on this device the first time it opens with a network, so open it once while online.</p>';
        log('OPEN src=' + url + ' via=none error=' + String(err && err.message || err));
      });
    }
    function close() {
      if (!ov || ov.hidden) return;
      ov.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', onKey, true);
      var back = opener && document.contains(opener) ? opener : btn; back.focus();
      log('CLOSE focus=' + (document.activeElement && (document.activeElement.id || document.activeElement.tagName)));
    }
    btn.addEventListener('click', function () { if (ov && !ov.hidden) close(); else open(); });
    // keep a copy on this device as soon as the page is up, so the panel opens offline even when this page has no service worker of its own
    var warm = function () { load(url).then(function (r) { log('WARM via=' + r.via + ' bytes=' + r.text.length); }, function () { /* offline and never seen: the panel says so when opened */ }); };
    if (document.readyState === 'complete') setTimeout(warm, 0); else window.addEventListener('load', function () { setTimeout(warm, 0); });
    return { open: open, close: close, url: url };
  }
  api.attach = attach;
  // a page that has a button with the id b-readme gets the panel with no wiring of its own (so a page's own script is not edited for it)
  function auto() { var b = document.getElementById('b-readme'); if (b && !b.getAttribute('data-rp')) { b.setAttribute('data-rp', '1'); attach(b); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})(typeof window !== 'undefined' ? window : globalThis);
