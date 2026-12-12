/**
 * BIM OOTB — Frictionless BIM. Two DBs. One browser. Zero install.
 * Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
 * SPDX-License-Identifier: MIT
 */
// nlp.js — Voice command + NLP query DSL (S211)
// Standalone module. No dependencies on walk.js, sitecam.js, or any other module.
// Uses Web Speech API (browser-native, no server, no cost) + keyword intent matching.
function setupNlp(A) {

  // ── Feature detection ──
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const HAS_VOICE = !!SR;
  console.log('[S211] §NLP_INIT voice=' + HAS_VOICE);

  // ── IFC class synonyms (from federation/nlp/intent_classifier.py) ──
  const SYNONYMS = {
    beam:     ['beam','member'],
    column:   ['column','pillar','post'],
    wall:     ['wall','partition'],
    slab:     ['slab','floor','deck'],
    door:     ['door','doorway'],
    window:   ['window'],
    roof:     ['roof'],
    stair:    ['stair','staircase','steps'],
    railing:  ['railing','handrail','balustrade'],
    duct:     ['duct','ductwork'],
    pipe:     ['pipe','piping'],
    valve:    ['valve'],
    light:    ['light','lighting','luminaire','fixture'],
    outlet:   ['outlet','socket'],
    pump:     ['pump'],
    fan:      ['fan'],
    panel:    ['panel','switchboard'],
    conduit:  ['conduit','cabletray'],
    furniture:['furniture','furnishing'],
    equipment:['equipment','device','unit'],
  };

  // ── Plurals → singular ──
  const PLURALS = {
    beams:'beam', columns:'column', walls:'wall', slabs:'slab', doors:'door',
    windows:'window', roofs:'roof', stairs:'stair', railings:'railing',
    ducts:'duct', pipes:'pipe', valves:'valve', lights:'light', outlets:'outlet',
    pumps:'pump', fans:'fan', panels:'panel', conduits:'conduit',
    fixtures:'light', fittings:'fitting',
  };

  function singularize(w) {
    const l = w.toLowerCase();
    if (PLURALS[l]) return PLURALS[l];
    if (l.endsWith('s') && l.length > 3) return l.slice(0, -1);
    return l;
  }

  function ifcLike(elementType) {
    const s = singularize(elementType);
    const syns = SYNONYMS[s];
    if (syns) return { sql: syns.map(() => `LOWER(ifc_class) LIKE LOWER(?)`).join(' OR '), params: syns.map(t => `%${t}%`) };
    return { sql: `LOWER(ifc_class) LIKE LOWER(?)`, params: [`%${s}%`] };
  }

  // ── Discipline synonyms ──
  const DISC_MAP = {
    structure:'STR', structural:'STR', str:'STR',
    architecture:'ARC', architectural:'ARC', arc:'ARC',
    electrical:'ELEC', electric:'ELEC', elec:'ELEC',
    plumbing:'PLB', plb:'PLB',
    fire:'FP', 'fire protection':'FP', fp:'FP',
    mechanical:'ACMV', acmv:'ACMV', hvac:'ACMV', 'air con':'ACMV',
    sanitary:'SAN', san:'SAN',
    heating:'HEAT', heat:'HEAT',
  };

  function discCode(word) {
    return DISC_MAP[word.toLowerCase()] || word.toUpperCase();
  }

  // ── Floor normalization ──
  // Must avoid "1" matching "10","11","1 Ceiling" etc.
  // Strategy: "Level 1" ends with space+digit or is exact — use trailing boundary
  function floorPattern(raw) {
    const n = raw.replace(/(\d+)(?:st|nd|rd|th)/i, '$1').toLowerCase();
    // Word numbers → digit, with exact end match (no trailing digits)
    const WORD_TO_NUM = {
      'ground':'0', 'one':'1', 'two':'2', 'three':'3', 'four':'4',
      'five':'5', 'six':'6', 'seven':'7', 'eight':'8', 'nine':'9', 'ten':'10',
      'first':'1', 'second':'2', 'third':'3', 'fourth':'4', 'fifth':'5',
    };
    if (n === 'roof') return '%roof%';
    if (n === 'basement') return '%basement%';
    const num = WORD_TO_NUM[n] || n;
    // "Level 1" but not "Level 10" — match digit at end of string or before space
    // SQLite LIKE doesn't have word boundaries, so use exact pattern:
    // "% N" matches "Level N" at end of storey name
    return `% ${num}`;
  }

  // ── Pattern matchers (from query_patterns.py, ported to JS) ──
  // Each returns { sql, desc } or null
  const PATTERNS = [
    // Floor-scoped count: "floor one doors", "floor 2 beams", "ground floor walls"
    { re: /^(?:floor|level)\s+(\S+)\s+(\w+)$/i,
      fn: m => {
        const ifc = ifcLike(m[2]); const bld = bldFilter();
        return {
          sql: `SELECT ifc_class, ${_pc()} as count, storey FROM elements_meta
                WHERE (${ifc.sql}) AND LOWER(storey) LIKE LOWER(?)
                ${bld.sql} GROUP BY ifc_class, storey`,
          params: [...ifc.params, floorPattern(m[1]), ...bld.params],
          desc: `${singularize(m[2])} on floor ${m[1]}`
        };
      }},
    { re: /^ground\s+floor\s+(\w+)$/i,
      fn: m => {
        const ifc = ifcLike(m[1]); const bld = bldFilter();
        return {
          sql: `SELECT ifc_class, ${_pc()} as count, storey FROM elements_meta
                WHERE (${ifc.sql}) AND LOWER(storey) LIKE LOWER(?)
                ${bld.sql} GROUP BY ifc_class, storey`,
          params: [...ifc.params, '%0%', ...bld.params],
          desc: `${singularize(m[1])} on ground floor`
        };
      }},
    // Count: "count doors", "how many beams"
    { re: /^(?:count|how many|number of)\s+(\w+)$/i,
      fn: m => {
        const ifc = ifcLike(m[1]); const bld = bldFilter();
        return {
          sql: `SELECT ifc_class, ${_pc()} as count FROM elements_meta
                WHERE (${ifc.sql}) ${bld.sql} GROUP BY ifc_class`,
          params: [...ifc.params, ...bld.params],
          desc: `count ${singularize(m[1])}`
        };
      }},
    // Quantity: "total area", "total length pipes" — element count (no QTO table needed)
    { re: /^total\s+(area|length|volume)(?:\s+(?:of\s+)?(\w+))?$/i,
      fn: m => {
        if (m[2]) {
          const ifc = ifcLike(m[2]); const bld = bldFilter();
          return {
            sql: `SELECT ifc_class, ${_pc()} as qty FROM elements_meta WHERE (${ifc.sql}) ${bld.sql} GROUP BY ifc_class ORDER BY qty DESC`,
            params: [...ifc.params, ...bld.params],
            desc: `total ${m[1]} of ${singularize(m[2])} (element count — no QTO dimensions in DB)`
          };
        }
        const bld = bldFilter('WHERE');
        return {
          sql: `SELECT ifc_class, ${_pc()} as qty FROM elements_meta ${bld.sql} GROUP BY ifc_class ORDER BY qty DESC`,
          params: [...bld.params],
          desc: `total ${m[1]} (element count — no QTO dimensions in DB)`
        };
      }},
    { re: /^floor\s+area$/i,
      fn: () => {
        const bld = bldFilter();
        return {
          sql: `SELECT ifc_class, ${_pc()} as qty FROM elements_meta
                WHERE LOWER(ifc_class) LIKE '%slab%' ${bld.sql} GROUP BY ifc_class`,
          params: [...bld.params],
          desc: 'slab count (floor area dimensions not in DB)'
        };
      }},
    // Discipline: "show structure", "show electrical", "what disciplines"
    { re: /^(?:show|list)\s+(\w+)(?:\s+elements)?$/i,
      fn: m => {
        const d = DISC_MAP[m[1].toLowerCase()];
        if (d) {
          const bld = bldFilter();
          return {
            sql: `SELECT ifc_class, ${_pc()} as count FROM elements_meta
                  WHERE discipline = ? ${bld.sql} GROUP BY ifc_class ORDER BY count DESC`,
            params: [d, ...bld.params],
            desc: `${m[1]} elements`
          };
        }
        // Fall through to search
        return null;
      }},
    { re: /^what\s+disciplines/i,
      fn: () => {
        const bld = bldFilter('WHERE');
        return {
          sql: `SELECT discipline, ${_pc()} as count FROM elements_meta
                ${bld.sql} GROUP BY discipline ORDER BY discipline`,
          params: [...bld.params],
          desc: 'all disciplines'
        };
      }},
    // Search: "find fire doors", "search concrete" → S233 navigate panel
    { re: /^(?:find|search|search for)\s+(.+)$/i,
      fn: m => {
        const term = m[1].replace(/[^\w\s]/g, '').trim();
        // S233: delegate to navigate.js find panel instead of NLP toast
        if (typeof A.openFindPanel === 'function') {
          A.openFindPanel(term);
          return { handled: true }; // S233: find panel handles display
        }
        // Fallback if navigate.js not loaded
        const bld = bldFilter(true);
        return {
          sql: `SELECT guid, ifc_class, element_name, storey FROM elements_meta
                WHERE (LOWER(element_name) LIKE LOWER(?)
                   OR LOWER(ifc_class) LIKE LOWER(?))
                ${bld.sql} LIMIT 50`,
          params: [`%${term}%`, `%${term}%`, ...bld.params],
          desc: `search "${term}"`
        };
      }},
  ];

  // ── Building filter helpers (parameterized) ──
  // §11 P7: every count pattern counts through ProvTotals (provisional walked devices left out; COUNT(*) when none).
  function _pc() { return ProvTotals.count(A.db, 'guid', 'nlp'); }
  function bldFilter(mode) {
    if (!A.activeBuilding) return { sql: '', params: [] };
    if (mode === 'WHERE') return { sql: `WHERE building = ?`, params: [A.activeBuilding] };
    if (mode === true) return { sql: `AND building = ?`, params: [A.activeBuilding] };
    return { sql: `AND building = ?`, params: [A.activeBuilding] };
  }
  function bldFilterQto(hasWhere) {
    if (!A.activeBuilding) return { sql: '', params: [] };
    return { sql: (hasWhere ? 'AND' : 'WHERE') + ` building = ?`, params: [A.activeBuilding] };
  }

  // ── Parse + execute ──
  function parseQuery(text) {
    const clean = text.replace(/[?.!,;]/g, '').trim();
    for (const p of PATTERNS) {
      const m = clean.match(p.re);
      if (m) {
        const result = p.fn(m);
        if (result) return result;
      }
    }
    return null;
  }

  // NL_DECODER_GUARD I3/I5: vocabulary mined from THIS building's own rows (extracted, never invented) — classes become nouns, material words become filters.
  let _vocabCache = null, _vocabBld = null;
  function _nlpVocab() {   // G13: the ONE context miner (BimDecoder.ctxFrom, shared with Find ▸ Ask), cached per building
    if (!A.db) return { classes: [], materials: [], storeys: [] };
    if (_vocabCache && _vocabBld === A.activeBuilding) return _vocabCache;
    _vocabCache = BimDecoder.ctxFrom(sql => A.db.exec(sql));
    _vocabBld = A.activeBuilding; return _vocabCache;
  }
  // G5 follow-up carry: the LAST answered plan's parsed slots — memory only (never stored), dropped when the building changes
  let _nlpLast = null;
  function _lastCarry() { return _nlpLast && _nlpLast.bld === A.activeBuilding ? _nlpLast.carry : null; }
  // G14 link (prompts/NLP_GUIDED_CATEGORIES.md §G14 link): the viewer on BroadcastChannel('bim-nl') — the channel is opened in the block after A._nlpExecute; this only posts what was answered
  let _linkCh = null;
  function _linkAsked(q, summary) {
    if (!_linkCh) return;
    const m = { type: 'asked', q: q, from: 'viewer' }; if (summary != null) m.summary = summary;
    _linkCh.postMessage(m); console.log('[NLP2026] §NLP_LINK asked "' + String(q).substring(0, 60) + '"');
  }
  // NL_DECODER_GUARD I9: what the decoder could not answer — LOCAL ONLY (never sent, never rows). Buckets the misses so frequency, not guesswork, decides what to build next.
  const MISS_KEY = 'bim_nlp_miss_v1', MISS_CAP = 300;
  function _nlpMissLog(text, d) {
    try {
      const log = JSON.parse(localStorage.getItem(MISS_KEY) || '[]');
      log.push({ t: Date.now(), q: String(text).slice(0, 200), needs: d.needs || 'unknown', unknown: d.unknown || [] });
      localStorage.setItem(MISS_KEY, JSON.stringify(log.slice(-MISS_CAP)));
    } catch (e) { /* private mode / quota: the log is best-effort */ }
  }
  A.nlpMissLog = function () { try { return JSON.parse(localStorage.getItem(MISS_KEY) || '[]'); } catch (e) { return []; } };
  A.nlpMissExport = function () {
    const log = A.nlpMissLog(), by = {};
    log.forEach(x => { by[x.needs] = (by[x.needs] || 0) + 1; });
    const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), total: log.length, byNeeds: by, misses: log }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bim_nlp_misses.json'; a.click();
    return by;
  };

  // ── "total cost" / "cost of beams" / "cost of structure level 1" — §COST_ONE_BASIS (owner 2026-11-22; spec prompts/CAPEX_DASHBOARD.md §COST-ONE-BASIS):
  // the decoder names the elements; the price is rate x quantity in the rate's own unit, the SAME function the Find bar and the > ERP push use
  // (A.costBasis -> find_erp_push.js basisAmount -> ProjFold.lineAmounts). No rate lookup, no count x rate, no fallback price lives in this file.
  function runCost(d) {
    const bld = bldFilter(d.whereSql ? true : 'WHERE');
    const sql = d.sql + ' ' + bld.sql;
    const params = [...(d.params || []), ...bld.params];
    console.log('[S211] §NLP_SQL ' + sql.replace(/\s+/g, ' ').substring(0, 120));
    const go = () => {
      let guids = [];
      try { const r = A.db.exec(sql, params); guids = r.length ? r[0].values.map(v => v[0]) : []; } catch (e) { showToast('Query error: ' + e.message, null, 'warn'); console.log('[S211] §NLP_ERR ' + e.message); return; }
      if (!guids.length) { showToast((typeof _TRL!=='undefined'&&_TRL.ui_no_results||'No results for "{q}"').replace('{q}', d.desc), null, 'info'); console.log('[S211] §NLP_EMPTY desc="' + d.desc + '"'); return; }
      const cb = A.costBasis(new Set(guids));
      if (!cb) { showToast('Nothing costable — this model has no element sizes', null, 'info'); console.log('[S211] §ASK_COST INCONCLUSIVE desc="' + d.desc + '" elements=' + guids.length + ' reason=no-priced-rows'); return; }
      const rowsNZ = cb.detail.filter(x => Number(x.amount) !== 0);
      // the bracket = the chosen language's currency at its own pack's factor (rates.js costSecondCurrency; CAPEX_DASHBOARD.md 2026-11-24 SPEC), else the pack's own pair
      const secP = typeof window.costSecondCurrency === 'function' ? window.costSecondCurrency(cb.cur)
        : Promise.resolve({ cur: typeof _TRL!=='undefined'&&_TRL.cur2||'USD', factor: typeof _TRL!=='undefined'&&_TRL.cur_rate||3.91, op: 'div', src: 'pack', locale: '-' });
      Promise.all([A.costText(cb.cur, cb.exact), secP].concat(rowsNZ.map(x => A.costText(cb.cur, x.amount)))).then(all => {
        const txt = all[0], sec = all[1], texts = [txt].concat(all.slice(2));
        const cur2 = sec.cur, second = sec.op === 'mul' ? Number(cb.exact) * sec.factor : Number(cb.exact) / sec.factor;
        console.log('[S211] §COST_LOCAL locale=' + sec.locale + ' src=' + sec.src + ' cur=' + cb.cur + ' cur2=' + cur2 + ' factor=' + sec.factor + ' op=' + sec.op + ' second=' + second);
        const unpricedN = Object.keys(cb.unpriced || {}).length;
        const summary = txt + ' (' + cur2 + ' ' + second.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0}) + ') \u2014 ' + d.desc;
        const vals = rowsNZ.map((x, i) => [x.cls, x.qty + ' ' + x.unit, x.rate, texts[i + 1]]);
        showToast(summary, { cols: ['ifc_class', 'qty (rate unit)', 'rate', 'cost'], vals, parsed: { desc: d.desc } }, 'ok');
        rowsNZ.forEach(x => console.log('[S211] §ASK_COST_ROW cls=' + x.cls + ' unit=' + x.unit + ' rate=' + x.rate + ' qty=' + x.qty + ' amount=' + x.amount));
        console.log('[S211] §ASK_COST scope="' + d.desc + '" elements=' + cb.elements + ' exact=' + cb.exact + ' text="' + txt + '" lines=' + cb.lines + ' tasks=' + cb.tasks + ' cur=' + cb.cur + ' pack=' + cb.pack +
          ' billedZero=' + unpricedN + (unpricedN ? '[' + Object.keys(cb.unpriced).join(',') + ']' : '') + ' ms=' + cb.ms + ' basis=find_bar');
      });
    };
    if (typeof A.costBasis === 'function') go();
    else if (typeof A.loadNavigate === 'function') A.loadNavigate().then(go, e => { showToast('Cost needs the Find panel: ' + e.message, null, 'warn'); });
    else showToast('Cost needs the Find panel', null, 'warn');
  }

  // ── NL_GUIDED G12: Find's selection is the scope of the question — and NEVER invisibly (amber band chip; every answer also states it) ──
  let _scopeOffSig = null;   // signature of the selection the user dismissed with ✕ (clears when the selection changes)
  const _scopeSig = sc => sc ? JSON.stringify([sc.disciplines, sc.storeys, sc.type, sc.name]) : '';
  // §91 (bim-ootb prompts/PDF2BIM_VECTOR_PROBE.md): a question's own words are never its scope. Find's name box holding the very text asked (the Find panel's example
  //   chips write it there; so does a question typed into Find) is the QUESTION, not a name filter: since G12 "total cost" asked from Find priced elements NAMED
  //   "total cost" -> "No results" (UAT guide B3.1's own path, bisected to #3663). Other facets (discipline, storey, type) stay the scope.
  const _scopeFor = (sc, q) => { if (!sc || !q || !sc.name || sc.name.trim().toLowerCase() !== String(q).trim().toLowerCase()) return sc; const r = Object.assign({}, sc, { name: '' }); return (r.disciplines && r.disciplines.length) || (r.storeys && r.storeys.length) || r.type ? r : null; };
  function _scopeNow(q) {
    try { const sc = _scopeFor(typeof A.findScope === 'function' ? A.findScope() : null, q);
      if (!sc) return null; if (_scopeOffSig && _scopeOffSig === _scopeSig(sc)) return null; return sc; } catch (e) { return null; }
  }
  // ── G15 (prompts/NLP_GUIDED_CATEGORIES.md §G15): every NL surface on the app's ONE panel theme (viewer.html .bim-panel, S265) — meaning kept as an ACCENT only:
  //    green = an answer, amber = your move (a chip, a refusal with choices), sky = information. One chip style, ghost buttons, the panel's own close.
  if (!document.getElementById('nlp-theme')) {
    const st = document.createElement('style'); st.id = 'nlp-theme';
    st.textContent =
      '.nlp-glass{background:rgba(10,10,30,0.72);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid rgba(255,255,255,0.12)}' +
      'html.is-phone .nlp-glass{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(10,10,30,0.94)}' +
      '.nlp-chip{background:rgba(255,193,7,0.10);color:#ffc107;border:1px solid rgba(255,193,7,0.45);border-radius:12px;padding:3px 10px;font:11px system-ui,-apple-system,sans-serif;cursor:pointer;white-space:nowrap;margin-right:4px}' +
      '.nlp-chip:hover{background:rgba(255,193,7,0.22)}' +
      '.nlp-ghost{background:transparent;color:#cfd8dc;border:1px solid rgba(255,255,255,0.15);border-radius:8px;cursor:pointer;font:13px system-ui,-apple-system,sans-serif;padding:7px 10px;line-height:1;flex-shrink:0}' +
      '.nlp-ghost:hover{background:rgba(255,255,255,0.08);color:#fff}' +
      '.nlp-x{background:none;border:none;color:#9aa4ad;font-size:20px;line-height:1;min-width:40px;min-height:36px;border-radius:8px;cursor:pointer;flex-shrink:0}' +
      '.nlp-x:hover{color:#fff;background:rgba(255,255,255,0.1)}' +
      '#nlp-input{flex:1;background:rgba(255,255,255,0.06);color:#fff;border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:8px 10px;font:14px system-ui,-apple-system,sans-serif;outline:none}' +
      '#nlp-input:focus{border-color:#4fc3f7}' +
      '#nlp-toast.bim-panel{top:50%;left:50%;transform:translate(-50%,-50%);width:420px;max-width:88vw;padding:16px 46px 14px 18px;font-size:13px;z-index:300;text-align:left;' +
        'border-left:3px solid #4fc3f7;box-shadow:0 8px 32px rgba(0,0,0,0.5);cursor:default;animation:nlpFadeIn 0.2s ease-out}' +
      '.nlp-fig{font-size:22px;font-weight:600;color:#fff;line-height:1.25}.nlp-fig2{font-size:13px;color:#9aa4ad;font-weight:400;margin-left:4px}' +
      '.nlp-what{font-size:12px;color:#9aa4ad;font-weight:400}.nlp-msg{font-size:15px;color:#e0e0e0;line-height:1.35}' +
      '.nlp-acts{margin-top:10px;display:flex;gap:6px;flex-wrap:wrap}' +
      '.nlp-act{background:rgba(79,195,247,0.10);color:#4fc3f7;border:1px solid rgba(79,195,247,0.35);border-radius:6px;padding:3px 10px;font:12px system-ui,-apple-system,sans-serif;cursor:pointer}' +
      '.nlp-act:hover{background:rgba(79,195,247,0.22)}' +
      '.nlp-table{max-height:180px;overflow-y:auto;margin-top:10px;font:12px ui-monospace,Menlo,monospace}.nlp-table table{width:100%;border-collapse:collapse}' +
      '.nlp-table th{text-align:left;padding:3px 6px;border-bottom:1px solid rgba(255,255,255,0.15);color:#9aa4ad;font-weight:500}' +
      '.nlp-table td{padding:3px 6px;border-bottom:1px solid rgba(255,255,255,0.06)}' +
      '#nlp-suggest{background:rgba(10,10,30,0.92);border:1px solid rgba(255,255,255,0.15);border-radius:10px;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}' +
      'html.is-phone #nlp-suggest{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(10,10,30,0.97)}';
    document.head.appendChild(st);
  }
  const _esc = v => String(v == null ? '\u2014' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);   // file text never becomes markup
  const band = document.createElement('div');
  band.id = 'nlp-band';
  band.className = 'nlp-glass';
  band.style.cssText = 'position:fixed;top:72px;left:0;right:0;z-index:20;display:none;gap:6px;flex-wrap:wrap;padding:5px 12px';   // the chips in it are amber = your move
  document.body.appendChild(band);
  function _bandChip(label, onTap, title) {
    const b = document.createElement('button');
    b.textContent = label; if (title) b.title = title;
    b.className = 'nlp-chip';
    b.onclick = e => { e.stopPropagation(); onTap(); }; return b;
  }
  let _chooserOn = false;   // the chooser stays until the user taps a choice or types again — focus/tap redraws must not erase it
  function _renderBand() {
    if (_chooserOn) return;
    const sc = _barVisible ? _scopeNow() : null;
    band.innerHTML = '';
    if (!sc) { band.style.display = 'none'; return; }
    const lab = BimDecoder.scopeLabel ? BimDecoder.scopeLabel(sc) : '';
    band.appendChild(_bandChip('In: ' + lab + '  \u00d7', () => { _scopeOffSig = _scopeSig(A.findScope && A.findScope()); _renderBand(); },
      'Questions are asked within what Find has selected. Tap to ask the whole building instead.'));
    band.style.display = 'flex';
  }
  function _showChooser(text, d) {
    _chooserOn = true; band.innerHTML = ''; band.style.display = 'flex';
    d.choose.forEach(c => band.appendChild(_bandChip(c.label, () => {
      if (!c.scope) _scopeOffSig = _scopeSig(A.findScope && A.findScope());   // building-wide: drop the scope for this ask
      _chooserOn = false; _renderBand(); executeQuery(text);
    })));
  }
  // G8: a refusal's alternatives as amber chips (your move) — each was decoded and answered by the decoder; a tap asks it
  function _showAlts(alts) {
    _chooserOn = true; band.innerHTML = ''; band.style.display = 'flex';
    alts.forEach(q => band.appendChild(_bandChip(q, () => {
      _chooserOn = false; _renderBand(); const i = document.getElementById('nlp-input'); if (i) i.value = q; executeQuery(q);
    }, 'Try this question instead')));
    console.log('[NLP2026] §NLP_ALTS n=' + alts.length + ' ' + JSON.stringify(alts).substring(0, 160));
  }
  // G14a (prompts/NLP_GUIDED_CATEGORIES.md §G14a): a line led by `#` is a GlobalId PREFIX, through the ONE grammar + the ONE lookup the Help panels use
  //   (common/help/help_grammar.js + help_guid.js). The decoder has no GUID path of its own any more. Returns true when the line was a `#` line.
  function _hashGuid(text) {
    if (typeof HelpGrammar === 'undefined' || typeof HelpGuid === 'undefined') return false;
    const g = HelpGrammar.parse(text);
    if (g.kind !== 'doc') return false;
    const typed = g.number, p = HelpGuid.plan(typed);
    if (p.kind === 'usage') {
      clearHighlights();
      showToast(typeof _TRL !== 'undefined' && _TRL.ui_help_doc_usage || 'Type # then at least ' + p.min + ' characters of an element GlobalId', null, 'info');
      console.log('[NLP2026] §NLP_HASHGUID kind=usage typed=' + JSON.stringify(typed));
      return true;
    }
    let a;
    try {
      const r = A.db.exec(p.sql, p.params), c = A.db.exec(p.countSql, p.params);
      a = HelpGuid.answer(r.length ? r[0].values : [], c.length ? c[0].values[0][0] : 0);
    } catch (e) { showToast('Query error: ' + e.message, null, 'warn'); console.log('[NLP2026] §NLP_HASHGUID_ERR ' + e.message); return true; }
    const kind = !a.hits.length ? 'none' : a.hits.length === 1 && !a.more ? 'one' : 'many';
    const table = { cols: ['ifc_class', 'element_name', 'guid'], vals: a.hits.map(h => [h.cls, h.name, h.guid]), parsed: { desc: '#' + typed } };
    if (kind === 'none') { clearHighlights(); showToast('No element whose id starts with ' + typed, null, 'warn'); }
    else if (kind === 'one') {
      const h = a.hits[0];
      showToast(h.cls + ' · ' + (h.name || '-') + ' · ' + h.guid, table, 'ok');
      highlightGuids([h.guid]);
      if (typeof A.zoomToGuid === 'function') A.zoomToGuid(h.guid);   // final leaf → frame it (the decoder's n === 1 LEAFZOOM path)
    } else {
      showToast(a.total + ' elements whose id starts with ' + typed + (a.more ? ' — first ' + a.hits.length + ' shown' : ''), table, 'ok');
      highlightGuids(a.hits.map(h => h.guid));
    }
    console.log('[NLP2026] §NLP_HASHGUID kind=' + kind + ' hits=' + a.hits.length + ' total=' + a.total + (kind === 'one' ? ' LEAFZOOM' : '') + ' typed=' + JSON.stringify(typed));
    return true;
  }
  function executeQuery(text) {
    if (!A.db) { showToast('No building loaded', null, 'warn'); return; }
    if (_hashGuid(text)) return;   // G14a: `#<GlobalId prefix>` never reaches the decoder or the legacy regex
    // NLP2026: typed natural-language decoder (decoder.js). Tries first; on no-match it
    // falls through to the legacy regex PATTERNS below. See decoder.js "HOW TO USE".
    if (typeof BimDecoder !== 'undefined') {
      try {
        const d = BimDecoder.decode(text, Object.assign({ countExpr: ProvTotals.count(A.db, 'guid', 'decoder'), scope: _scopeNow(text), last: _lastCarry() }, _nlpVocab()));
        if (d && !d.refuse && d.kind !== 'none') { _nlpLast = { bld: A.activeBuilding, carry: d.carry || null }; _useBump(String(text).trim()); _linkAsked(String(text).trim(), d.desc); }   // G5 carry · G13 an ANSWERED question ranks the suggestions · G14 link: the map shows it
        if (d && d.refuse) {   // NL_DECODER_GUARD: said so honestly — the legacy regex below must NOT guess at it
          clearHighlights(); showToast(d.desc, null, 'warn');
          if (d.needs === 'choose') _showChooser(text, d); else { _nlpMissLog(text, d); if (d.alts && d.alts.length) _showAlts(d.alts); }
          console.log('[NLP2026] §NLP_REFUSE needs=' + d.needs + (d.unknown && d.unknown.length ? ' unknown=' + d.unknown.join(',') : '') + ' "' + String(text).substring(0, 60) + '"');
          return;
        }
        if (d && d.kind === 'cost') { runCost(d); return; }   // §COST_ONE_BASIS: priced by the Find bar's own basis, never here
        if (d && d.kind === 'derived') {   // G14c: volume derived from the element meshes (mesh_volume.js); the decoder words it, the gate refuses open meshes
          if (typeof BimMeshVolume === 'undefined') { showToast('Volume from the meshes needs mesh_volume.js — not loaded', null, 'warn'); console.log('[NLP2026] §NLP_DERIVED INCONCLUSIVE no-module'); return; }
          const f = BimDecoder.formatDerived(d, BimMeshVolume.derive((s, p) => A.db.exec(s, p || []), d.guidSql, d.guidParams));
          clearHighlights(); showToast(f.summary, f.refuse ? null : { cols: f.table.cols, vals: f.table.vals, parsed: { desc: d.desc } }, f.refuse ? 'warn' : 'ok');
          if (f.refuse) _nlpMissLog(text, f);
          console.log('[NLP2026] §NLP_DERIVED ' + (f.refuse ? 'REFUSED' : 'OK') + ' "' + f.summary.substring(0, 90) + '"');
          return;
        }
        if (d && d.kind !== 'none') {
          const cur = typeof _TRL!=='undefined'&&_TRL.cur||'RM',
                cur2 = typeof _TRL!=='undefined'&&_TRL.cur2||'USD',
                rate = typeof _TRL!=='undefined'&&_TRL.cur_rate||3.91;
          const f = BimDecoder.formatResult(d, (s, p) => A.db.exec(s, p || []), { cur, cur2, rate });
          // Mobile guard: huge result sets show the COUNT only — lighting up tens of
          // thousands of meshes is the one heavy op. Leaf (single element) zooms in.
          const n = f.guids ? f.guids.length : 0, HL_CAP = 2000;
          const note = n > HL_CAP ? '  (too many to show in 3D — count only)' : '';
          showToast(f.summary + note, { cols: f.table.cols, vals: f.table.vals, parsed: { desc: d.desc } }, 'ok');
          if (!n || n > HL_CAP) { clearHighlights(); }
          else {
            highlightGuids(f.guids);
            if (n === 1 && typeof A.zoomToGuid === 'function') A.zoomToGuid(f.guids[0]); // final leaf → frame it
          }
          console.log('[NLP2026] §NLP_DEC kind=' + d.kind + ' n=' + n + (n > HL_CAP ? ' COUNT_ONLY' : '') + (n === 1 ? ' LEAFZOOM' : '') + ' "' + f.summary.substring(0, 60) + '"');
          return;
        }
      } catch (e) { console.log('[NLP2026] §NLP_DEC_ERR ' + e.message + ' — legacy fallback'); }
    }
    const parsed = parseQuery(text);
    if (!parsed) {
      // Unknown query — suggest closest
      showToast(typeof _TRL!=='undefined'&&_TRL.ui_no_match||'No match. Try: "count doors" or "floor 1 walls"', null, 'warn');
      console.log('[S211] §NLP_NO_MATCH input="' + text + '"');
      return;
    }
    if (parsed.handled) return; // S233: find panel took over, no toast needed
    console.log('[S211] §NLP_SQL ' + parsed.sql.replace(/\s+/g, ' ').substring(0, 120));
    try {
      const rows = A.db.exec(parsed.sql, parsed.params || []);
      if (!rows.length || !rows[0].values.length) {
        // Empty result — show what's available
        let avail = '';
        try {
          const bldAvail = bldFilter('WHERE');
          const cls = A.db.exec('SELECT DISTINCT ifc_class FROM elements_meta ' + bldAvail.sql + ' ORDER BY ifc_class LIMIT 10', bldAvail.params);
          if (cls.length) avail = '\nAvailable: ' + cls[0].values.map(r => r[0]).join(', ');
        } catch(e) { console.warn('[S227] §NLP_AVAIL_ERR ' + e.message); }
        showToast((typeof _TRL!=='undefined'&&_TRL.ui_no_results||'No results for "{q}"').replace('{q}', parsed.desc) + avail, null, 'info');
        console.log('[S211] §NLP_EMPTY desc="' + parsed.desc + '"');
        return;
      }
      const cols = rows[0].columns;
      const vals = rows[0].values;
      // Format summary
      let summary = '';
      if (cols.includes('count')) {
        const total = vals.reduce((s, r) => s + (r[cols.indexOf('count')] || 0), 0);
        summary = total.toLocaleString() + ' ' + parsed.desc;
      } else {
        summary = vals.length + ' results — ' + parsed.desc;
      }
      showToast(summary, { cols, vals, parsed }, 'ok');
      console.log('[S211] §NLP_RESULT rows=' + vals.length + ' desc="' + parsed.desc + '"');

      // Highlight GUIDs in 3D if result has guid column
      if (cols.includes('guid')) {
        highlightGuids(vals.map(r => r[cols.indexOf('guid')]));
      }
    } catch (err) {
      showToast('Query error: ' + err.message, null, 'warn');
      console.log('[S211] §NLP_ERR ' + err.message);
    }
  }

  // ── Highlight GUIDs ──
  let _nlpHighlights = [];
  function highlightGuids(guids) {
    clearHighlights();
    const guidSet = new Set(guids);
    A.collectMeshes(o => o.isMesh).forEach(obj => {
      const g = A.guidMap[obj.id];
      if (g && guidSet.has(g)) {
        obj.material.emissive.setHex(0x224422);
        _nlpHighlights.push(obj);
      }
    });
    console.log('[S211] §NLP_HIGHLIGHT n=' + _nlpHighlights.length + '/' + guids.length);
  }
  function clearHighlights() {
    _nlpHighlights.forEach(obj => { if (obj.material) obj.material.emissive.setHex(0x000000); });
    _nlpHighlights = [];
  }

  // ── Toast UI (progressive, non-cluttering) ──
  let _toast = null;
  let _toastTimer = null;
  function showToast(summary, data, type) {
    dismissToast();
    _toast = document.createElement('div');
    _toast.id = 'nlp-toast';
    _toast.className = 'bim-panel';   // G15: the app's one panel theme; the status is a 3 px accent, not a filled slab
    _toast.style.borderLeftColor = type === 'ok' ? '#81c784' : type === 'warn' ? '#ffc107' : '#4fc3f7';
    // the answer: the figure first (large), what it is second (muted); a cost's second currency muted beside the figure
    const text = String(summary == null ? '' : summary), cut = type === 'ok' ? text.indexOf(' \u2014 ') : -1;
    if (cut > 0) {
      let fig = text.slice(0, cut), fig2 = '';
      const m2 = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(fig); if (m2) { fig = m2[1]; fig2 = m2[2]; }
      // §91 (bim-ootb prompts/PDF2BIM_VECTOR_PROBE.md): the line a person reads is the line the UAT guide quotes (B3.1) — `BDT 15,342,507.97 (USD 127,854) — total building cost`:
      //   the second currency keeps its brackets and the label follows ` — ` INLINE (muted); only the size / colour is G15's
      const f = document.createElement('div'); f.className = 'nlp-fig'; f.textContent = fig;
      if (fig2) { const f2 = document.createElement('span'); f2.className = 'nlp-fig2'; f2.textContent = ' (' + fig2 + ')'; f.appendChild(f2); }
      const w = document.createElement('span'); w.className = 'nlp-what'; w.textContent = ' \u2014 ' + text.slice(cut + 3); f.appendChild(w);
      _toast.appendChild(f);
    } else { const m = document.createElement('div'); m.className = 'nlp-msg'; m.textContent = text; _toast.appendChild(m); }
    const acts = document.createElement('div'); acts.className = 'nlp-acts';
    // Show in 3D button (if guid results)
    if (data && data.cols && data.cols.includes('guid')) {
      const btn3d = document.createElement('button');
      btn3d.textContent = typeof _TRL!=='undefined'&&_TRL.ui_show_3d||'Show in 3D';
      btn3d.className = 'nlp-act';
      btn3d.onclick = () => { highlightGuids(data.vals.map(r => r[data.cols.indexOf('guid')])); };
      acts.appendChild(btn3d);
    }
    // Expand to table (on demand)
    if (data && data.vals && data.vals.length > 0) {
      const expandBtn = document.createElement('button');
      expandBtn.textContent = (typeof _TRL!=='undefined'&&_TRL.ui_details||'Details ({n})').replace('{n}', data.vals.length);
      expandBtn.className = 'nlp-act';
      expandBtn.onclick = () => {
        if (_toast.querySelector('.nlp-table')) { _toast.querySelector('.nlp-table').remove(); return; }
        clearTimeout(_toastTimer); // pin it
        const tbl = document.createElement('div');
        tbl.className = 'nlp-table';
        const maxRows = Math.min(data.vals.length, 20);
        let html = '<table><tr>' + data.cols.map(c => `<th>${_esc(c)}</th>`).join('') + '</tr>';
        for (let i = 0; i < maxRows; i++) html += '<tr>' + data.vals[i].map(v => `<td>${_esc(v)}</td>`).join('') + '</tr>';
        if (data.vals.length > maxRows) html += `<tr><td colspan="${data.cols.length}" style="color:#9aa4ad">... ${data.vals.length - maxRows} more</td></tr>`;
        html += '</table>';
        tbl.innerHTML = html;
        _toast.appendChild(tbl);
      };
      acts.appendChild(expandBtn);
    }
    if (acts.children.length) _toast.appendChild(acts);
    // Dismiss — the panel's own close (44 px target on a phone, viewer.html .bim-panel-close)
    const xBtn = document.createElement('button');
    xBtn.textContent = '\u00d7';
    xBtn.className = 'bim-panel-close'; xBtn.title = 'Close';
    xBtn.addEventListener('pointerup', function(e) { e.stopPropagation(); dismissToast(true); });
    _toast.appendChild(xBtn);
    // S275: Prevent toast pointerup from closing Find panel
    _toast.addEventListener('pointerup', function(e) { e.stopPropagation(); });
    document.body.appendChild(_toast);
    // No auto-dismiss — user closes with × button
  }

  function dismissToast(clearInput) {
    clearTimeout(_toastTimer);
    if (_toast) { _toast.remove(); _toast = null; }
    clearHighlights();
    if (clearInput && _barVisible && input) { input.value = ''; input.focus(); }
  }

  // ── Search bar UI (Stage 2 — slim bar, slides in) ──
  let _barVisible = false;
  const bar = document.createElement('div');
  bar.id = 'nlp-bar';
  bar.className = 'nlp-glass';
  bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:20;display:none;padding:6px 12px;align-items:center;gap:6px';

  const input = document.createElement('input');
  input.id = 'nlp-input';
  input.type = 'text';
  input.placeholder = typeof _TRL!=='undefined'&&_TRL.ui_nlp_placeholder||'count doors, floor 1 walls, total cost, Find fire pump...';
  // styled by #nlp-input in the G15 sheet
  // input._kd is what the later re-wire removes — it was never assigned, so every Enter ran the query TWICE (history, highlight, and the miss log all doubled)
  input._kd = e => {
    if (e.key === 'Enter') { e.preventDefault(); executeQuery(input.value); }
    if (e.key === 'Escape') { toggleBar(); }
  };
  input.addEventListener('keydown', input._kd);
  // History dropdown on arrow-down in empty input
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' && !input.value) { showHistory(); e.preventDefault(); }
  });
  bar.appendChild(input);

  // Go button — subdued so mic stands out
  const goBtn = document.createElement('button');
  goBtn.id = 'nlp-go';
  goBtn.textContent = typeof _TRL!=='undefined'&&_TRL.ui_go||'Go';
  goBtn.className = 'nlp-ghost';
  goBtn.onclick = () => { A._nlpExecute ? A._nlpExecute(input.value) : executeQuery(input.value); };
  bar.appendChild(goBtn);

  // Mic button (only if Web Speech API available)
  let _recognition = null;
  let _listening = false;
  if (HAS_VOICE) {
    const micBtn = document.createElement('button');
    micBtn.id = 'nlp-mic';
    micBtn.textContent = '\uD83C\uDFA4'; // 🎤
    micBtn.title = typeof _TRL!=='undefined'&&_TRL.ui_tt_voice||'Voice command';
    micBtn.className = 'nlp-ghost'; micBtn.style.cssText = 'font-size:18px;padding:5px 9px;transition:background 0.2s';
    micBtn.onclick = toggleVoice;
    bar.appendChild(micBtn);
  }

  // Close button — must be large enough to tap on mobile
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '\u00d7';
  closeBtn.id = 'nlp-close';
  closeBtn.className = 'nlp-x'; closeBtn.setAttribute('data-trl-title', 'ui_close');
  const closeTitle = function () { closeBtn.title = typeof window._trl === 'function' ? window._trl('ui_close', null, 'Close') : 'Close'; };   // built by code AFTER the loader's one data-trl pass (the viewer page does not run the late-node dictionary): take the text now, and again on every 'trl-ready' (W-VIEWER-I18N wiring leak)
  closeTitle(); if (typeof window.addEventListener === 'function') window.addEventListener('trl-ready', closeTitle);
  closeBtn.onclick = function(e) { e.stopPropagation(); toggleBar(); };
  bar.appendChild(closeBtn);

  // Example chips
  const chips = document.createElement('div');
  chips.id = 'nlp-chips';
  chips.className = 'nlp-glass';
  chips.style.cssText = 'position:fixed;top:48px;left:0;right:0;z-index:20;display:none;padding:5px 12px;overflow-x:auto;white-space:nowrap';
  const EXAMPLES = ['count doors','floor 1 walls','total cost','show structure','find fire doors'];
  EXAMPLES.forEach(ex => {
    const chip = document.createElement('button');
    chip.textContent = ex;
    chip.className = 'nlp-chip';
    chip.onclick = () => { input.value = ex; A._nlpExecute ? A._nlpExecute(ex) : executeQuery(ex); };
    chips.appendChild(chip);
  });

  document.body.appendChild(bar);
  document.body.appendChild(chips);
  // the scope chip follows Find's selection — event-driven (no timer, S286 idle gate): on focus, typing, and after any tap while the bar is open
  input.addEventListener('focus', _renderBand);
  input.addEventListener('input', function () { _chooserOn = false; _renderBand(); clearTimeout(_sgT); _sgT = setTimeout(_sgShow, 120); });
  input.addEventListener('blur', function () { setTimeout(_sgHide, 150); });
  document.addEventListener('pointerup', function () { if (_barVisible) setTimeout(_renderBand, 60); });

  // ── G13: suggestions while typing — the SAME generator + live previews as Find ▸ Ask (decoder.js suggest / previewOf); amber = your move, green = the answer ──
  const USE_KEY = 'bim_nlp_use_v1';   // shared with Find ▸ Ask: question text → times answered (local only, text only, capped)
  function _useRead() { try { return JSON.parse(localStorage.getItem(USE_KEY) || '{}'); } catch (e) { return {}; } }
  function _useBump(q) {
    try { const u = _useRead(); u[q] = (u[q] || 0) + 1; const ks = Object.keys(u);
      if (ks.length > 200) ks.sort((a, b) => u[a] - u[b]).slice(0, ks.length - 200).forEach(k => { delete u[k]; });
      localStorage.setItem(USE_KEY, JSON.stringify(u)); } catch (e) { /* best effort */ }
  }
  let _sgT = null, _sgGen = 0, _sgSel = -1, _sgRows = [], _pvCache = new Map(), _pvBld = null;
  const sgBox = document.createElement('div');
  sgBox.id = 'nlp-suggest';
  sgBox.style.cssText = 'position:fixed;top:48px;left:12px;z-index:21;max-height:260px;overflow-y:auto;min-width:280px;max-width:calc(100vw - 24px);display:none;font:13px system-ui,-apple-system,sans-serif';   // glass: #nlp-suggest in the G15 sheet
  document.body.appendChild(sgBox);
  function _sgHide() { _sgGen++; sgBox.style.display = 'none'; sgBox.innerHTML = ''; _sgRows = []; _sgSel = -1; }
  function _sgMark() { _sgRows.forEach((r, i) => { r.el.style.background = i === _sgSel ? 'rgba(255,255,255,0.08)' : 'transparent'; }); }
  function _sgRun(q) { input.value = q; _sgHide(); A._nlpExecute ? A._nlpExecute(q) : executeQuery(q); }
  function _sgShow() {
    const gen = ++_sgGen, text = input.value;
    if (!_barVisible || !A.db || typeof BimDecoder === 'undefined' || !BimDecoder.suggest || !text.trim()) { _sgHide(); return; }
    const ctx = Object.assign({ countExpr: ProvTotals.count(A.db, 'guid', 'decoder'), scope: _scopeNow(text), usage: _useRead() }, _nlpVocab());
    const list = BimDecoder.suggest(text, ctx, { max: 6 });
    sgBox.innerHTML = ''; _sgRows = []; _sgSel = -1;
    if (!list.length) { sgBox.style.display = 'none'; return; }
    if (_pvBld !== A.activeBuilding) { _pvCache = new Map(); _pvBld = A.activeBuilding; }
    list.forEach(x => {
      const el = document.createElement('div'), qEl = document.createElement('span'), pvEl = document.createElement('span');
      el.style.cssText = 'padding:7px 12px;cursor:pointer;display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(255,255,255,0.06)';
      qEl.textContent = x.q; qEl.style.color = '#ffc107'; pvEl.style.cssText = 'color:#81c784;white-space:nowrap';
      el.appendChild(qEl); el.appendChild(pvEl);
      el.addEventListener('pointerdown', e => { e.preventDefault(); _sgRun(x.q); });   // pointerdown: before the input's blur hides the list
      sgBox.appendChild(el); _sgRows.push({ q: x.q, el, pvEl });
    });
    sgBox.style.display = 'block';
    // the green answer beside each: ONE preview per animation frame; a newer keystroke (gen) cancels the rest; cached per building + scope
    const sig = JSON.stringify(ctx.scope || null); let k = 0;
    const step = () => {
      if (gen !== _sgGen || k >= _sgRows.length) return;
      const r = _sgRows[k++], key = sig + '|' + r.q;
      let pv = _pvCache.get(key);
      if (pv === undefined) { pv = BimDecoder.previewOf(r.q, ctx, (s2, p) => A.db.exec(s2, p || [])); _pvCache.set(key, pv); }
      r.pvEl.textContent = pv ? String(pv.text).split(' \u2014 ')[0] : '';
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ── History ──
  const HISTORY_KEY = 'bim_nlp_history';
  function addHistory(text) {
    let h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    h = h.filter(x => x !== text);
    h.unshift(text);
    if (h.length > 10) h = h.slice(0, 10);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
  }
  function showHistory() {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    if (!h.length) return;
    dismissHistory();
    const drop = document.createElement('div');
    drop.id = 'nlp-history';
    drop.style.cssText = 'position:fixed;top:42px;left:12px;z-index:21;background:#222;' +
      'border:1px solid #555;border-radius:4px;max-height:200px;overflow-y:auto;min-width:200px';
    h.forEach(q => {
      const item = document.createElement('div');
      item.textContent = q;
      item.style.cssText = 'padding:6px 10px;cursor:pointer;font-size:13px;color:#ccc;border-bottom:1px solid #333';
      item.onmouseenter = () => item.style.background = '#333';
      item.onmouseleave = () => item.style.background = 'transparent';
      item.onclick = () => { input.value = q; executeQuery(q); dismissHistory(); };
      drop.appendChild(item);
    });
    document.body.appendChild(drop);
    setTimeout(() => document.addEventListener('click', _historyClickAway, { once: true }), 100);
  }
  function dismissHistory() {
    const el = document.getElementById('nlp-history');
    if (el) el.remove();
  }
  function _historyClickAway(e) {
    const el = document.getElementById('nlp-history');
    if (el && !el.contains(e.target)) el.remove();
  }

  // Wrap executeQuery to also save history
  const _origExec = executeQuery;
  A._nlpExecute = function(text) {
    if (!text || !text.trim()) return;
    addHistory(text.trim());
    _origExec(text.trim());
  };
  // ── G14 link: the viewer joins BroadcastChannel('bim-nl') (prompts/NLP_GUIDED_CATEGORIES.md §G14 link; witness viewer/tests/witness_nlp_link.js) ──
  // an `ask` whose text EQUALS a registry feature name (the Help palette's name; desktop-only rows skipped on a phone) runs that feature;
  // anything else runs as an NL question through A._nlpExecute — the typed + Enter path. Exact names only; nothing is ever eval'd.
  function _linkFeature(q) {
    const k = String(q).trim().toLowerCase(), acts = window._mainPillActions || [];
    for (let i = 0; i < acts.length; i++) {
      const act = acts[i]; if (!act || typeof act.fn !== 'function') continue;
      if (act.platform === 'desktop' && window._isMobile) continue;   // the Help palette's own rule (scene.js entries:)
      const nm = act.name || (act.id ? act.id.charAt(0).toUpperCase() + act.id.slice(1) : '');
      if (nm && nm.toLowerCase() === k) return { act: act, name: nm };
    }
    const keys = typeof window._keyRows === 'function' ? window._keyRows() : [];   // key rows (scene.js)
    for (let j = 0; j < keys.length; j++) { const r = keys[j]; if (r && typeof r.action === 'function' && String(r.name || '').toLowerCase() === k) return { act: { fn: r.action, name: r.name }, name: r.name }; }
    return null;
  }
  // ── G16 (1) the app port (prompts/NLP_GUIDED_CATEGORIES.md §G16 (1); witness viewer/tests/witness_nl_port.js W-NL-PORT): the NL tab reads the
  // building this tab has open — SELECT only, capped — and nothing else. erp/sql_lens.js is not loaded by the viewer, so _portClassify is
  // Lens.classify's rules (comments + quoted strings stripped first; one statement; SELECT or WITH … SELECT) plus the G16 extras: no
  // PRAGMA / ATTACH / DETACH / VACUUM / INSERT / UPDATE / DELETE / CREATE / DROP / ALTER and no REPLACE (except the replace() function) anywhere.
  const PORT_CAP = 5000, PORT_HL_CAP = 2000;   // rows per query · guids per select (= the NL bar's HL_CAP)
  function _portStrip(sql) {   // = erp/sql_lens.js stripSql: comments removed, quoted strings + quoted identifiers collapsed
    const s = String(sql), n = s.length; let out = '', i = 0;
    while (i < n) { const c = s.charAt(i), d = s.charAt(i + 1);
      if (c === '-' && d === '-') { while (i < n && s.charAt(i) !== '\n') i++; out += ' '; continue; }
      if (c === '/' && d === '*') { i += 2; while (i < n && !(s.charAt(i) === '*' && s.charAt(i + 1) === '/')) i++; i += 2; out += ' '; continue; }
      if (c === "'") { i++; while (i < n) { if (s.charAt(i) === "'" && s.charAt(i + 1) === "'") { i += 2; continue; } if (s.charAt(i) === "'") { i++; break; } i++; } out += "''"; continue; }
      if (c === '"' || c === '`') { const q = c; i++; while (i < n && s.charAt(i) !== q) i++; i++; out += '"x"'; continue; }
      if (c === '[') { i++; while (i < n && s.charAt(i) !== ']') i++; i++; out += '"x"'; continue; }
      out += c; i++; }
    return out;
  }
  function _portClassify(sql) {
    if (typeof sql !== 'string') return { ok: false, why: 'no sql text' };
    const t = _portStrip(sql).trim().replace(/;\s*$/, '').trim(); if (!t) return { ok: false, why: 'empty statement' };
    if (t.indexOf(';') >= 0) return { ok: false, why: 'more than one statement (a stacked ;)' };
    const w = /\b(pragma|attach|detach|vacuum|insert|update|delete|create|drop|alter)\b/i.exec(t) || /\breplace\b(?!\s*\()/i.exec(t);
    if (w) return { ok: false, why: w[0].toUpperCase() + ' is not read-only' };
    const first = ((/^[A-Za-z]+/.exec(t)) || [''])[0].toLowerCase();
    if (first === 'select') return { ok: true, kind: 'select' };
    if (first === 'with') { const toks = t.match(/[A-Za-z_]+|[()]/g) || []; let depth = 0, main = null;
      for (let i = 1; i < toks.length; i++) { const k = toks[i]; if (k === '(') depth++; else if (k === ')') depth--; else if (depth === 0 && /^(select|insert|update|delete|replace)$/i.test(k)) { main = k.toLowerCase(); break; } }
      return main === 'select' ? { ok: true, kind: 'with-select' } : { ok: false, why: 'WITH ... ' + String(main || 'no SELECT').toUpperCase() + ' is not a SELECT' }; }
    return { ok: false, why: 'only SELECT is run, not ' + (first.toUpperCase() || 'that') };
  }
  function _portParams(p) {   // positional array or named object of plain values; anything else is refused
    if (p == null) return [];
    const plain = v => v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean';
    if (Array.isArray(p)) return p.every(plain) ? p : null;
    if (typeof p === 'object') return Object.keys(p).every(k => plain(p[k])) ? p : null;
    return null;
  }
  function _portDbUrl() {   // A.DB_URL = config.js: ?db= || localStorage pwa_last_db || the default; absolute so another page can open it
    if (!A.DB_URL) return null;
    try { return new URL(A.DB_URL, location.href).href; } catch (x) { return String(A.DB_URL); }
  }
  let _portSeen = null;   // what was last announced: { db, bld, url }
  function _portMsg(type) {
    let elements = null;
    if (A.db) { try { const r = A.db.exec('SELECT COUNT(*) FROM elements_meta'); elements = r.length ? r[0].values[0][0] : null; } catch (x) { elements = null; } }
    const msg = { type: type, from: 'viewer', app: 'viewer', building: A.activeBuilding || null, dbUrl: _portDbUrl(), elements: elements };
    _portSeen = { db: A.db || null, bld: A.activeBuilding || null, url: A.DB_URL || null };
    return msg;
  }
  function _portSend(type) { const m = _portMsg(type); _linkCh.postMessage(m); console.log('[NLP2026] §NL_PORT ' + type + ' building=' + m.building + ' elements=' + m.elements + ' dbUrl=' + String(m.dbUrl).substring(0, 80)); }
  // no building-loaded event exists in the viewer (A.activeBuilding is assigned in streaming.js / city.js / scene.js): a change is announced
  // as `state` before the first message handled after it
  function _portCheck() { if (_portSeen && (_portSeen.db !== (A.db || null) || _portSeen.bld !== (A.activeBuilding || null) || _portSeen.url !== (A.DB_URL || null))) _portSend('state'); }
  function _portQuery(m) {
    const id = m.id, sql = m.sql, head = String(sql == null ? '' : sql).replace(/\s+/g, ' ').substring(0, 80);
    const reply = r => { r.type = 'result'; r.id = id; _linkCh.postMessage(r); };
    if (!A.db) { console.log('[NLP2026] §NL_PORT query "' + head + '" error=no building loaded'); reply({ error: 'no building loaded' }); return; }
    const cls = _portClassify(sql), params = _portParams(m.params);
    const why = !cls.ok ? cls.why : (params === null ? 'params must be plain values' : null);
    if (why) { console.log('[NLP2026] §NL_PORT query "' + head + '" refused=' + why); reply({ error: 'refused: ' + why }); return; }
    let st = null;
    try {   // prepare runs ONE statement only (a second defence behind the classifier); rows past the cap are stepped, counted, never copied
      st = A.db.prepare(sql); st.bind(params);
      const columns = st.getColumnNames(), rows = []; let total = 0;
      while (st.step()) { total++; if (total <= PORT_CAP) rows.push(st.get()); }
      const r = { columns: columns, rows: rows }; if (total > PORT_CAP) { r.capped = true; r.total = total; }
      console.log('[NLP2026] §NL_PORT query "' + head + '" rows=' + rows.length + ' total=' + total + (r.capped ? ' CAPPED' : ''));
      reply(r);
    } catch (err) { const msg = String(err && err.message || err); console.log('[NLP2026] §NL_PORT query "' + head + '" error=' + msg.substring(0, 80)); reply({ error: msg }); }
    finally { if (st) try { st.free(); } catch (x) { /* already freed */ } }
  }
  function _portSelect(m) {
    const gs = Array.isArray(m.guids) ? m.guids.filter(g => typeof g === 'string' && g) : [];
    if (gs.length > PORT_HL_CAP) { clearHighlights(); console.log('[NLP2026] §NL_PORT select n=' + gs.length + ' COUNT_ONLY (cap ' + PORT_HL_CAP + ')'); _linkCh.postMessage({ type: 'selected', n: 0, total: gs.length, capped: true }); return; }
    // the app's ONE select path (Find's focusElement, main.js _bimHighlight uses it: it lights instanced meshes too); loaded on demand. Fallback: the NL bar's own highlight.
    const viaFocus = f => { if (!gs.length) { if (A.clearFocusElement) A.clearFocusElement(); } else f(gs, { item: gs.length === 1, frame: true });
      console.log('[NLP2026] §NL_PORT select n=' + gs.length + ' via=focusElement'); _linkCh.postMessage({ type: 'selected', n: gs.length, via: 'focusElement' }); };
    if (typeof A.focusElement === 'function') return viaFocus(A.focusElement);
    if (typeof A.loadNavigate === 'function') { A.loadNavigate().then(() => { if (typeof A.focusElement === 'function') viaFocus(A.focusElement); else _portSelectOwn(gs); }, () => _portSelectOwn(gs)); return; }
    _portSelectOwn(gs);
  }
  function _portSelectOwn(gs) {
    if (!gs.length) clearHighlights(); else highlightGuids(gs);
    if (gs.length === 1 && typeof A.zoomToGuid === 'function') A.zoomToGuid(gs[0]);
    console.log('[NLP2026] §NL_PORT select n=' + gs.length + ' lit=' + _nlpHighlights.length + (gs.length === 1 ? ' LEAFZOOM' : '') + ' via=highlight');
    _linkCh.postMessage({ type: 'selected', n: gs.length, lit: _nlpHighlights.length, via: 'highlight' });
  }
  if ('BroadcastChannel' in window) {
    _linkCh = new BroadcastChannel('bim-nl');
    if (typeof setInterval === 'function') setInterval(() => { if (_portSeen) _portCheck(); }, 1500);
    if (window.addEventListener) window.addEventListener('pagehide', () => { try { _linkCh.postMessage({ type: 'bye', app: 'viewer', from: 'viewer' }); } catch (e) {} });
    _linkCh.onmessage = function (e) {
      const m = (e && e.data) || {};
      if (m.to && m.to !== 'viewer') return;   // G17 (6): another app's
      if (m.type !== 'hello') _portCheck();   // G16 (1): a building change since the last announcement → `state` first
      if (m.type === 'query') { _portQuery(m); return; }
      if (m.type === 'select') { _portSelect(m); return; }
      if (m.type === 'controls' || m.type === 'set' || m.type === 'help') {   // G17 (B) + Help me: panel_controls_port.js (lazy)
        if (A.lazy) A.lazy('nlcontrols').then(() => NlControls.handle(m, x => _linkCh.postMessage(x))).catch(e => console.log('§NL_PORT controls ' + e.message));
        return;
      }
      if (m.type === 'close') {   // G18 (7): "shutdown" said twice in the NL. The viewer saves what is pending as it unloads (helpers.js beforeunload flush). A page may close only a tab a script opened
        //   (MDN window.close) → when the browser refuses, this tab becomes the Closed page, so the 3D and the microphone stop. 1.2 s first: the NL's "Closing." is heard.
        console.log('[NLP2026] §NL_PORT close received');
        if (typeof window.close === 'function') setTimeout(function () { try { window.close(); } catch (x) { /* refused */ } setTimeout(function () { console.log('[NLP2026] §NL_PORT close closed=' + !!window.closed); if (!window.closed && window.location && window.location.replace) window.location.replace('../nl/closed.html'); }, 400); }, 1200);
        return;
      }
      if (m.type === 'run' && typeof m.name === 'string' && m.name.trim()) {   // G16: a feature by its EXACT registry name (same gate as ask); never the NL path
        const f = _linkFeature(m.name);
        console.log('[NLP2026] §NL_PORT run "' + m.name.substring(0, 60) + '" -> ' + (f ? 'feature' : 'none'));
        if (!f) { _linkCh.postMessage({ type: 'asked', q: m.name, error: 'no such feature', from: 'viewer' }); return; }   // lead 2026-12-04: the NL tab can say so
        try { f.act.fn(); } catch (err) { console.log('[NLP2026] §NLP_LINK feature_err ' + f.name + ' ' + err.message); _linkCh.postMessage({ type: 'asked', q: f.name, error: 'feature failed: ' + err.message, from: 'viewer' }); return; }
        _linkAsked(f.name); return;
      }
      if (m.type === 'ask' && typeof m.q === 'string' && m.q.trim()) {
        const f = _linkFeature(m.q);
        console.log('[NLP2026] §NLP_LINK ask "' + m.q.substring(0, 60) + '" -> ' + (f ? 'feature' : 'question'));
        if (f) {
          try { f.act.fn(); } catch (err) { console.log('[NLP2026] §NLP_LINK feature_err ' + f.name + ' ' + err.message); return; }
          _linkAsked(f.name);
        } else { input.value = m.q.trim(); A._nlpExecute(m.q); }
        return;
      }
      console.log('[NLP2026] §NLP_LINK recv ' + String(m.type).substring(0, 20));
      if (m.type === 'hello') _portSend('hello-back');   // G16 (1): with the building, its file and its element count
    };
    _portSend('hello');
  }
  // FIND_ASK_ANSWERS.md §H — the Ask sentence grammar reads discipline synonyms from HERE (one owner)
  A._nlpDiscMap = DISC_MAP;
  // Re-wire input handler
  input.removeEventListener('keydown', input._kd);
  input.addEventListener('keydown', e => {   // THE live handler (the one above is removed here)
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && _sgRows.length) {   // G13: walk the suggestions
      _sgSel = e.key === 'ArrowDown' ? Math.min(_sgSel + 1, _sgRows.length - 1) : Math.max(_sgSel - 1, -1); _sgMark(); e.preventDefault(); return;
    }
    if (e.key === 'Enter') { e.preventDefault(); A.inputWasVoice = false; if (_sgSel >= 0 && _sgRows[_sgSel]) { _sgRun(_sgRows[_sgSel].q); return; } _sgHide(); A._nlpExecute(input.value); }
    if (e.key === 'Escape') { if (sgBox.style.display !== 'none') { _sgHide(); return; } toggleBar(); }
    if (e.key === 'ArrowDown' && !input.value) { showHistory(); e.preventDefault(); }
  });

  // ── Voice recognition ──
  function toggleVoice() {
    if (_listening) { _recognition.stop(); return; }
    _recognition = new SR();
    _recognition.continuous = false;
    _recognition.interimResults = true;
    _recognition.lang = 'en-US';

    const micBtn = document.getElementById('nlp-mic');
    _recognition.onstart = () => {
      _listening = true;
      micBtn.style.background = '#f44336';
      micBtn.style.borderColor = '#f44336';
      console.log('[S211] §VOICE_START');
    };
    _recognition.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          input.value = t;
          input.style.fontStyle = 'normal';
          input.style.color = '#fff';
          const conf = (e.results[i][0].confidence * 100).toFixed(0);
          console.log('[S211] §VOICE_FINAL "' + t + '" conf=' + conf + '%');
          A.inputWasVoice = true;  // S233: voice modality flag
          A._nlpExecute(t);
        } else {
          input.value = t;
          input.style.fontStyle = 'italic';
          input.style.color = '#888';
        }
      }
    };
    _recognition.onerror = (e) => {
      console.log('[S211] §VOICE_ERR ' + e.error);
      if (e.error === 'no-speech') {
        A.status.textContent = typeof _TRL!=='undefined'&&_TRL.ui_no_speech||'No speech detected \u2014 tap mic again';
      }
    };
    _recognition.onend = () => {
      _listening = false;
      micBtn.style.background = '#444';
      micBtn.style.borderColor = '#666';
    };
    _recognition.start();
  }

  // ── Toggle search bar ──
  function toggleBar() {
    _barVisible = !_barVisible;
    bar.style.display = _barVisible ? 'flex' : 'none';
    chips.style.display = _barVisible ? 'block' : 'none';
    if (_barVisible) {
      input.value = '';
      input.style.fontStyle = 'normal';
      input.style.color = '#fff';
      input.focus();
      _renderBand();
    } else {
      _chooserOn = false; band.style.display = 'none'; _sgHide();
      dismissToast();
      dismissHistory();
      if (_listening && _recognition) _recognition.stop();
      // S233: closing search bar also exits find/navigate
      if (typeof A.closeFindPanel === 'function') A.closeFindPanel();
    }
    const btn = document.getElementById('nlp-btn');
    if (btn) {
      btn.style.background = _barVisible ? '#4fc3f7' : '#444';
      btn.style.color = _barVisible ? '#000' : '#fff';
    }
  }
  A.toggleNlp = toggleBar;

  // ── G18 (4)+(5) "Talk" (prompts/NLP_GUIDED_CATEGORIES.md §G18 (4)(5); witness nl/tests/witness_nl_sheet.js W-NL-SHEET): the ONE way into the NL from this tab.
  //   Desktop → the NL tab (reused by name). Phone (config.js window._caps.phone) → ONE same-site iframe of nl/index.html?sheet=1, in one of two states the FRAME
  //   asks for (postMessage {nlSheet:'open'|'btn'|'hide'}, same origin, from that frame only): 'open' = a bottom panel, and the 3D view's centre moves up into the
  //   uncovered part (camera view offset = half the panel's height); 'btn' = the frame shrinks to a small Talk pill (its waveform moves while listening), the view
  //   offset is cleared; 'hide' = gone (✕), voice stopped. The frame is created on the first open only; the conversation is kept. ?mut=newtab = W-NL-SHEET's mutant.
  let _nlSheet = null, _nlMode = null;
  const _NL_PILL = { w: 220, h: 58 };   // chat icon + waveform + label + speaker toggle
  function _heapMB() { const m = performance && performance.memory; return m ? Math.round(m.usedJSHeapSize / 1048576) : null; }
  function _nlFrame() { return document.getElementById('nl-sheet-frame'); }
  function _nlViewOffset(px) {   // px = the panel's height covering the canvas bottom; 0 = clear
    const c = A.camera; if (!c || !c.setViewOffset) return;
    const v = c.view, y = Math.round(px / 2);
    if (px > 0 && v && v.enabled && v.offsetY === y && v.fullWidth === window.innerWidth && v.fullHeight === window.innerHeight) return;   // G18 (6): unchanged → no redraw (the frame echoes 'open' back; a redraw of a big model is the panel's only long task, W-NL-PERF)
    if (px > 0) c.setViewOffset(window.innerWidth, window.innerHeight, 0, y, window.innerWidth, window.innerHeight);
    else if (c.view && c.view.enabled) c.clearViewOffset(); else return;
    c.updateProjectionMatrix(); if (A.markDirty) A.markDirty();
    console.log('[NLP2026] §NL_SHEET view_offset y=' + (px > 0 ? Math.round(px / 2) : 0));
  }
  function _nlApply(m) {
    if (!_nlSheet) return; _nlMode = m; const p = _nlSheet;
    if (m === 'hide') { p.style.display = 'none'; _nlViewOffset(0); return; }
    p.style.display = 'block';
    if (m === 'btn') { p.className = ''; p.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom));width:' + _NL_PILL.w + 'px;height:' + _NL_PILL.h + 'px;z-index:1200;display:block;background:transparent;border:0;padding:0;overflow:visible'; _nlViewOffset(0); }
    else {   // NOT a .bim-panel: §PANEL-AUTOPLACE would refit it on every reopen (300 px wide, pinned top-left — W-NL-SHEET H5/H8 caught it) and §SHEET would close it on a tap on the model;
      // the look = the phone panel's (viewer.html `html.is-phone .bim-panel` + the §SHEET bottom-sheet radius), copied
      p.className = ''; p.style.cssText = 'position:fixed;left:0;right:0;bottom:0;transform:none;height:62vh;height:62dvh;z-index:1200;display:block;padding:0;border-radius:14px 14px 0 0;overflow:hidden;background:rgba(10,10,30,0.92);border:1px solid rgba(255,255,255,0.15);border-bottom:0;box-sizing:border-box';
      _nlViewOffset(p.getBoundingClientRect().height); }
  }
  const _nlOn = (t, f) => { if (typeof window.addEventListener === 'function') window.addEventListener(t, f); };   // a host without events (the witnesses' vm sandbox) simply has no Talk panel
  _nlOn('message', function (e) {
    const f = _nlFrame(); if (!f || e.source !== f.contentWindow || e.origin !== location.origin) return;
    const m = e.data && e.data.nlSheet; if (m !== 'open' && m !== 'btn' && m !== 'hide') return;
    if (m === 'hide') { closeNlTalk(); return; }
    _nlApply(m); console.log('[NLP2026] §NL_SHEET state=' + m);
  });
  _nlOn('resize', function () { if (_nlMode === 'open' && _nlSheet) _nlViewOffset(_nlSheet.getBoundingClientRect().height); });   // after A._onResize (added earlier): the offset is re-based on the new size
  function openNlTalk() {
    const phone = !!(window._caps && window._caps.phone) && !/[?&]mut=newtab\b/.test(location.search);
    if (!phone) { window.open('../nl/index.html', 'bim_nl'); console.log('[NLP2026] §NL_SHEET newtab'); return; }
    { const cp = document.getElementById('cmd-palette'); if (cp && cp.offsetParent !== null && typeof window.showCommandPalette === 'function') { window.showCommandPalette(); console.log('[NLP2026] §NL_SHEET closed the Help list'); } }   // Talk is picked from the Help list: close it, or it stays on top of the panel (film take 2026-12-05)
    const first = !_nlSheet, h0 = _heapMB();
    if (first) {
      const p = document.createElement('div'); p.id = 'nl-sheet';
      const f = document.createElement('iframe'); f.id = 'nl-sheet-frame'; f.src = '../nl/index.html?sheet=1'; f.setAttribute('allow', 'microphone'); f.title = 'Talk';
      f.setAttribute('allowtransparency', 'true'); f.style.cssText = 'width:100%;height:100%;border:0;background:transparent;display:block';
      f.addEventListener('load', function () { setTimeout(function () { console.log('[NLP2026] §NL_SHEET loaded heap_before_open=' + h0 + ' heap_now=' + _heapMB()); }, 3000); }, { once: true });   // the frame's cost, read after it has loaded
      p.appendChild(f); document.body.appendChild(p); _nlSheet = p;
    } else { try { const w = _nlFrame().contentWindow; if (w && w.__nlSheetMode) w.__nlSheetMode('open'); } catch (e) { /* frame not ready: the app opens it below */ } }
    _nlApply('open');
    console.log('[NLP2026] §NL_SHEET open first=' + first + ' heap_before=' + h0 + ' heap_after=' + _heapMB());
  }
  function closeNlTalk() {
    if (!_nlSheet) return;
    let stopped = false;
    try { const w = _nlFrame().contentWindow; if (w && w.__nlVoice) { w.__nlVoice.stop(); stopped = true; } } catch (e) { stopped = false; }   // same site; a frame not loaded yet has no voice
    _nlApply('hide');
    console.log('[NLP2026] §NL_SHEET close voice_stopped=' + stopped);
  }
  A.openNlTalk = openNlTalk; A.closeNlTalk = closeNlTalk;

  // Expose for main.js
  window.toggleNlp = toggleBar;

  // ── CSS animation ──
  if (!document.getElementById('nlp-style')) {
    const style = document.createElement('style');
    style.id = 'nlp-style';
    style.textContent = '@keyframes nlpFadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }';
    document.head.appendChild(style);
  }

  console.log('[S211] §NLP_READY patterns=' + PATTERNS.length + ' voice=' + HAS_VOICE);
}
