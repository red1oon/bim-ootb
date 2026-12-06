// decoder.js — typed natural-language → SQL decoder for BIM elements_meta + qto_cache
// Pure JS, NO DOM / NO THREE / NO sql.js. NO LLM. Voice dropped (mis-hears IDs/numbers).
//
// ═══════════════════════════════════════════════════════════════════════════════
// HOW TO USE (in the viewer — see nlp.js wiring):
//   1. Load this file before nlp.js:  <script src="decoder.js?v=1"></script>
//   2. Decode user text → a query plan:
//        const d = BimDecoder.decode(userText, { storeys: distinctStoreyStrings });
//        // d.kind ∈ none|count|list|cost|qto|rank|group|compare|derived ; d.sql, d.params, d.desc  (derived = G14c mesh volume: run BimMeshVolume.derive(exec, d.guidSql, d.guidParams) → BimDecoder.formatDerived)
//   3. Run + format in one call (exec = (sql,params)=>db.exec(...) sql.js shape):
//        const f = BimDecoder.formatResult(d, exec, { cur:'RM', cur2:'USD', rate:3.91 });
//        // f.summary (string for the toast) , f.guids (array → highlight in 3D) , f.table
//
// WHAT IT UNDERSTANDS (plain typed English, tolerant of filler/order/case):
//   • count / show   "how many doors"  "show me all the doors"  "doors"
//   • cost           "total cost"  "how much do the doors cost"  "cost of structural"   (plan = the guids; nlp.js prices them, one basis)
//   • real dimension "total area of walls" (m²)  "pipe length" (m)   ← from qto_cache.qty
//   • compound       "doors and windows"
//   • storey scope   "doors on level 2"  "ground floor walls"  (resolved vs real storeys)
//   • negation       "doors not on level 1"
//   • range          "doors between level 2 and 4"
//   • superlative     "most common element"  "which floor has the most doors"
//   • breakdown      "what disciplines are there"  "how many storeys"
//   Pass ctx.storeys (the building's DISTINCT storey strings) so "level 3" resolves
//   exactly against ANY naming — English "Level 3", Malay "Aras 03", Swedish "VÅNING 3".
//
// To EXTEND: add element words to SYNONYMS/PLURALS, disciplines to DISC_MAP. Costs &
// dimensions come from qto_cache (extracted) — never a hardcoded rate. Proven 38/38 on
// Hospital + 92/92 across 7 buildings (sandbox_nlp/stress.js, cross.js).
// ═══════════════════════════════════════════════════════════════════════════════
//
// "Most at the cheapest" = deterministic RULES (free), not an LLM (expensive).
// Intent-extraction: scan cleaned text for verb (count|cost|qty|rank|show), element
// noun(s), storey (incl. negation + range), discipline — then BUILD the SQL.
//
// PRIME RULE: invents nothing. Counts from elements_meta; costs & real dimensions
// (area M2 / length M) from qto_cache (extracted). Never a hardcoded guess.
//
// v2 hardening (kills the silent-wrongs found in stress.js):
//   • compound nouns  "doors and windows"        → OR both
//   • negation        "doors not on level 1"     → storey NOT LIKE
//   • range           "doors between level 2 and 4" → storey IN {2,3,4}
//   • superlative      "which floor has most doors" / "most common element" → rank
//   • real QTO         "total area of walls"      → SUM(qty) WHERE uom='M2'  (not count)

(function (root) {
  'use strict';

  const SYNONYMS = {
    beam: ['beam', 'member'], column: ['column', 'pillar', 'post'],
    wall: ['wall', 'partition'], slab: ['slab', 'floor', 'deck'],
    door: ['door', 'doorway'], window: ['window'], roof: ['roof'],
    stair: ['stair', 'staircase', 'steps'], railing: ['railing', 'handrail', 'balustrade'],
    duct: ['duct', 'ductwork'], pipe: ['pipe', 'piping'], valve: ['valve'],
    light: ['light', 'lighting', 'luminaire', 'fixture'], outlet: ['outlet', 'socket'],
    pump: ['pump'], fan: ['fan'], panel: ['panel', 'switchboard'],
    conduit: ['conduit', 'cabletray'], furniture: ['furniture', 'furnishing'],
    equipment: ['equipment', 'device', 'unit'], plate: ['plate'],
    covering: ['covering', 'ceiling'], sprinkler: ['sprinkler', 'firesuppression'],
    // NL_DECODER_GUARD I3 — IFC-schema classes present in the real DBs that no plain word reached
    transport: ['transport'], toilet: ['sanitaryterminal'], pipefitting: ['pipefitting'], ductfitting: ['ductfitting'],
    pipesegment: ['pipesegment'], ductsegment: ['ductsegment'], airterminal: ['airterminal'], curtainwall: ['curtainwall'],
    opening: ['opening'], footing: ['footing'], ramp: ['ramp'], alarm: ['alarm'], proxy: ['proxy'],
  };
  const PLURALS = {
    beams: 'beam', columns: 'column', walls: 'wall', slabs: 'slab', doors: 'door',
    windows: 'window', roofs: 'roof', stairs: 'stair', railings: 'railing',
    ducts: 'duct', pipes: 'pipe', valves: 'valve', lights: 'light', outlets: 'outlet',
    pumps: 'pump', fans: 'fan', panels: 'panel', conduits: 'conduit',
    fixtures: 'light', fittings: 'fitting', plates: 'plate', coverings: 'covering',
    ceilings: 'covering', sprinklers: 'sprinkler',
  };
  // NL_DECODER_GUARD I3 — words users actually say → canonical key (explicit; reversing SYNONYMS would turn 'floor' into a slab)
  const ALIAS = {
    luminaire: 'light', pillar: 'column', partition: 'wall', doorway: 'door', staircase: 'stair', handrail: 'railing',
    balustrade: 'railing', ductwork: 'duct', piping: 'pipe', switchboard: 'panel', socket: 'outlet', cabletray: 'conduit',
    lift: 'transport', elevator: 'transport', escalator: 'transport', wc: 'toilet', basin: 'toilet', sink: 'toilet',
    diffuser: 'airterminal', grille: 'airterminal', foundation: 'footing', ceiling: 'covering', furnishing: 'furniture',
  };
  // Malay (Terminal/LTU are Malaysian) → English token, applied before everything else
  const MALAY = {
    pintu: 'door', tingkap: 'window', dinding: 'wall', tiang: 'column', tangga: 'stair', paip: 'pipe', lampu: 'light',
    kipas: 'fan', pam: 'pump', bumbung: 'roof', siling: 'ceiling', lif: 'lift', tandas: 'toilet', rasuk: 'beam', papak: 'slab',
    senarai: 'list', tunjuk: 'show', jumlah: 'total', kos: 'cost', dan: 'and', di: 'on', pada: 'on', semua: 'all', luas: 'area', panjang: 'length',
  };
  const PHRASES = [[/\bpipe fittings?\b/g, 'pipefitting'], [/\bduct fittings?\b/g, 'ductfitting'], [/\bpipe segments?\b/g, 'pipesegment'],
    [/\bduct segments?\b/g, 'ductsegment'], [/\bair terminals?\b/g, 'airterminal'], [/\bcurtain walls?\b/g, 'curtainwall'],
    [/\bsanitary terminals?\b/g, 'toilet'], [/\bfire suppression\b/g, 'sprinkler'], [/\blight fixtures?\b/g, 'light'],
    [/\bberapa banyak\b/g, 'how many'], [/\bapa ada\b/g, 'what']];
  // words that are structure, not content: verbs, quantity/rank/cost cues, storey words, glue. Anything else must be a noun/discipline/material/number.
  const GLUE = new Set(('how many much number count counts total tally quantity qty show list where find display highlight select view cost costs price priced ' +
    'value worth budget expensive most least fewest highest lowest biggest largest smallest commonest common predominant element elements type types discipline ' +
    'disciplines storey storeys story stories floor floors level levels lvl aras våning vaning plan etasje etage between and or to not except excluding other ' +
    'besides apart from ground basement cellar roof attic gf g/f area length volume by per at stuff things items objects protection top ' +
    'here these selected highlighted selection current about also then them those ones it ' +
    'more fewer less than vs versus compare compared comparison difference material materials breakdown assigned without no with uppermost bottom').split(' '));
  const DISC_MAP = {
    structure: 'STR', structural: 'STR', str: 'STR',
    architecture: 'ARC', architectural: 'ARC', arc: 'ARC',
    electrical: 'ELEC', electric: 'ELEC', elec: 'ELEC',
    plumbing: 'PLB', plumb: 'PLB', plb: 'PLB',
    fire: 'FP', 'fire protection': 'FP', fp: 'FP',
    mechanical: 'ACMV', acmv: 'ACMV', hvac: 'ACMV', mep: 'MEP',
    sanitary: 'SAN', san: 'SAN', heating: 'HEAT', heat: 'HEAT',
  };
  const FILLER = new Set(['me', 'all', 'the', 'a', 'an', 'of', 'are', 'is', 'there',
    'please', 'kindly', 'just', 'do', 'we', 'have', 'i', 'want', 'to', 'see', 'get',
    'give', 'tell', 'whats', 'what', 's', 'in', 'on', 'this', 'building', 'now',
    'with', 'for', 'my', 'our', 'any', 'some', 'every', 'each', 'that', 'has', 'which',
    'can', 'you', 'could', 'would', 'like', 'know', 'need', 'looking', 'look', 'it', 'its', 'be', 'been', 'if', 'then', 'also', 'does', 'did', 'made']);
  const UOM = { area: 'M2', length: 'M', volume: 'M3' };

  function singularize(w) {
    const l = w.toLowerCase();
    if (PLURALS[l]) return PLURALS[l];
    if (l.endsWith('ies') && l.length > 4) return l.slice(0, -3) + 'y';   // proxies → proxy (was 'proxie' → "did not understand")
    if (l.endsWith('s') && l.length > 3) return l.slice(0, -1);
    return l;
  }
  function canon(t) { const s = singularize(t); return SYNONYMS[s] ? s : (ALIAS[s] || null); }
  function ifcLike1(token) {
    const s = canon(token) || singularize(token);
    const syns = SYNONYMS[s] || [s];
    // Match at a CAMEL-WORD START, never mid-word: '%light%' also counted IfcStairFlight / IfcRampFlight (f-LIGHT). Class names are uniformly IfcCamelCase
    // (42 buildings checked, incl. qto_cache), so GLOB with a capital first letter and case-free rest = "a word of the class name begins with this".
    const glob = t => '*' + t[0].toUpperCase() + t.slice(1).split('').map(ch => /[a-z]/.test(ch) ? '[' + ch + ch.toUpperCase() + ']' : ch).join('') + '*';
    return { sql: '(' + syns.map(() => 'ifc_class GLOB ?').join(' OR ') + ')', params: syns.map(glob), label: s };
  }
  function floorPattern(raw) {
    const n = String(raw).replace(/(\d+)(?:st|nd|rd|th)/i, '$1').toLowerCase();
    const W = { ground: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
      six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
      first: '1', second: '2', third: '3', fourth: '4', fifth: '5', sixth: '6', seventh: '7' };
    if (n === 'roof') return '%roof%';
    if (n === 'basement') return '%basement%';
    return '% ' + (W[n] || n);
  }

  // ── multi-noun (compound) ──
  function extractNouns(tokens, classMap) {
    const hits = [], seen = new Set();
    for (const t of tokens) {
      const s = singularize(t), c = canon(t);
      if (c && !seen.has(c)) { seen.add(c); hits.push(ifcLike1(t)); }
      else if (!c && classMap && classMap[s] && !seen.has(s)) { seen.add(s); hits.push({ sql: 'LOWER(ifc_class) = ?', params: [classMap[s]], label: s }); }
    }
    if (!hits.length) return null;
    return {
      sql: hits.length === 1 ? hits[0].sql : '(' + hits.map(h => h.sql).join(' OR ') + ')',
      params: hits.flatMap(h => h.params),
      label: hits.map(h => h.label).join(' + '), count: hits.length, hits,
    };
  }
  // G18 (8) rule 1: EVERY discipline the sentence names (distinct codes, in the order said) — "architecture and electrical" is both, never the first only.
  //   code = the first (the single-discipline shape every caller already read); word = the words said, joined; codes / words = the lists.
  function extractDiscipline(tokens) {
    const codes = [], words = [];
    for (const t of tokens) { const c = DISC_MAP[t]; if (c && codes.indexOf(c) < 0) { codes.push(c); words.push(t); } }
    return codes.length ? { code: codes[0], word: words.join(' and '), codes, words } : null;
  }
  // a sentence naming ≥ 2 disciplines when the file holds only some (ctx.discCounts): query the held ones and CARRY the missing words so the answer says it
  //   (never silently dropped). Nothing held → untouched (the honest "No results" of the whole sentence). A single discipline is untouched.
  function heldDisc(disc, ctx) {
    if (!disc || disc.codes.length < 2 || !ctx || !ctx.discCounts) return disc;
    const has = c => (ctx.discCounts[c] || 0) > 0, ix = disc.codes.map((c, i) => i);
    const held = ix.filter(i => has(disc.codes[i])), miss = ix.filter(i => !has(disc.codes[i]));
    if (!miss.length || !held.length) return disc;
    return { code: disc.codes[held[0]], word: held.map(i => disc.words[i]).join(' and '), codes: held.map(i => disc.codes[i]), words: held.map(i => disc.words[i]), missing: miss.map(i => disc.words[i]) };
  }
  // the ONE place a discipline becomes SQL: `discipline = ?` for one (byte-identical to before), `discipline IN (?, ?)` for several
  function pushDisc(where, params, disc) {
    if (disc.codes.length > 1) { where.push('discipline IN (' + disc.codes.map(() => '?').join(', ') + ')'); params.push(...disc.codes); }
    else { where.push('discipline = ?'); params.push(disc.code); }
  }
  // ── storey targets the user named: numbers (incl. range), ground, roof, basement ──
  const WORDNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
  const RX_TOPFLOOR1 = /\b(top|highest|uppermost|lowest|bottom)\s+(?:floor|level|storey|story)\b/, RX_TOPFLOOR = new RegExp(RX_TOPFLOOR1.source, 'g');
  function storeyTargets(text) {
    const r = text.match(/between\s+(?:level|floor|storey|lvl)?\s*(\d+)\s+(?:and|to|[-–])\s+(?:level\s+)?(\d+)/i);
    if (r) { let lo = +r[1], hi = +r[2]; if (lo > hi) { const t = lo; lo = hi; hi = t; }
      const out = []; for (let i = lo; i <= hi; i++) out.push({ kind: 'num', n: i }); return { targets: out, label: `level ${lo}–${hi}` }; }
    const tb = text.match(RX_TOPFLOOR1);   // G6: top / bottom storey by ELEVATION (resolved in extractStoreyClause; refused when the file has none)
    if (tb) return { targets: [{ kind: /^(top|highest|uppermost)$/.test(tb[1]) ? 'top' : 'bottom' }], label: (/^(top|highest|uppermost)$/.test(tb[1]) ? 'top' : 'bottom') + ' floor' };
    if (/\bground(\s+floor)?\b|\bg\/?f\b/.test(text)) return { targets: [{ kind: 'ground' }], label: 'ground floor' };
    if (/\bbasement\b|\bcellar\b/.test(text)) return { targets: [{ kind: 'basement' }], label: 'basement' };
    let m = text.match(/(?:level|floor|storey|story|lvl|aras|våning|vaning|plan|etasje|etage)\s*([0-9]+)/i)
         || text.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:floor|storey|level)\b/i);
    if (m) return { targets: [{ kind: 'num', n: WORDNUM[m[1].toLowerCase()] || +m[1] }], label: 'level ' + (WORDNUM[m[1].toLowerCase()] || +m[1]) };
    if (/\broof\b|\bbumbung\b|\battic\b/.test(text)) return { targets: [{ kind: 'roof' }], label: 'roof' };
    return null;
  }
  // resolve targets against the building's ACTUAL storey strings → exact, no overmatch, any language
  const ORD = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth' };
  function matchStorey(name, t) {
    const digits = (name.match(/\d+/g) || []).map(d => parseInt(d, 10));
    if (t.kind === 'num') return digits.includes(t.n) || (ORD[t.n] && new RegExp('\\b' + ORD[t.n] + '\\b', 'i').test(name));
    if (t.kind === 'ground') return digits.includes(0) || /ground|tanah|jalan/i.test(name);
    if (t.kind === 'roof') return /roof|bumbung|attic/i.test(name);
    if (t.kind === 'basement') return /basement|cellar/i.test(name);
    return false;
  }
  // G17 (1) (2026-12-04, found by W-ONE-TREE): words that spell the NAME of a storey of this building are the storey, not an element.
  //   "slabs on roof level" was counted as slabs + roofs, and the follow-up "and on roof level" (after slabs) answered "No results — count roof roof"
  //   while 7 slabs are on Roof Level. A storey name of 2+ words ("roof level") is always the storey; a 1-word name ("roof" on a model whose storey
  //   is "Roof") only after a place word ("on / at / in [the] roof"). A plural ("roofs") never matches a name, so "how many roofs" stays an element.
  function storeyNameTokens(tokens, storeys) {
    const out = new Set(); if (!storeys || !storeys.length) return out;
    const names = storeys.filter(Boolean).map(x => String(x).toLowerCase().split(/\s+/).filter(Boolean)).filter(w => w.length && w.some(t => /[a-z]/.test(t)));
    const PLACE = ['on', 'at', 'in'];
    for (let i = 0; i < tokens.length; i++) for (const nw of names) {
      if (i + nw.length > tokens.length || nw.some((t, j) => tokens[i + j] !== t)) continue;
      const located = PLACE.includes(tokens[i - 1]) || (tokens[i - 1] === 'the' && PLACE.includes(tokens[i - 2]));
      if (nw.length >= 2 || located) nw.forEach((t, j) => out.add(i + j));
    }
    return out;
  }
  // ── storey clause: adaptive when ctx.storeys given, else legacy LIKE fallback ──
  function extractStoreyClause(text, storeys, elev) {
    const t = storeyTargets(text);
    if (!t) return null;
    const negate = /\b(not|except|excluding|other than|apart from|besides)\b/.test(text);
    const tk = t.targets[0].kind;
    if (tk === 'top' || tk === 'bottom') {   // only when EVERY named storey has an elevation — a storey without one could be the top (HHS 'Roof Level')
      const named = (storeys || []).filter(x => x && !/^unknown$/i.test(x));
      if (!elev || !named.length || !named.every(x => typeof elev[x] === 'number')) return { noElev: true, sql: '1=0', params: [], label: t.label };
      const pick = named.reduce((a, b) => (tk === 'top' ? elev[b] > elev[a] : elev[b] < elev[a]) ? b : a);
      return { sql: `storey ${negate ? 'NOT IN' : 'IN'} (?)`, params: [pick], label: (negate ? 'not ' : '') + t.label + ' (' + pick + ')', negate, matched: [pick], byElev: true };
    }
    if (storeys && storeys.length) {
      const matched = storeys.filter(s => s && t.targets.some(tg => matchStorey(s, tg)));
      const label = (negate ? 'not ' : '') + t.label;
      if (!matched.length) return { sql: negate ? '1=1' : '1=0', params: [], label: label + ' (no such storey)' };
      const ph = matched.map(() => '?').join(',');
      return { sql: `storey ${negate ? 'NOT IN' : 'IN'} (${ph})`, params: matched.slice(), label, negate, matched };
    }
    // legacy: no storey list → pattern guess (works for "Level N")
    const parts = t.targets.map(tg => tg.kind === 'num' ? floorPattern(tg.n) : floorPattern(tg.kind));
    const sql = '(' + parts.map(() => `LOWER(storey) ${negate ? 'NOT LIKE' : 'LIKE'} ?`).join(negate ? ' AND ' : ' OR ') + ')';
    return { sql, params: parts, label: (negate ? 'not ' : '') + t.label, negate };
  }


  // G6 compare: every storey the text names, each resolved by the same resolver ("level 1 and 2": a bare number continues the numbered mention)
  function storeyMentions(text, storeys, elev) {
    const re = /\b(?:level|floor|storey|story|lvl|aras|våning|vaning|plan|etasje|etage)\s*\d+\b|\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+(?:floor|storey|level)\b|\bground(?:\s+floor)?\b|\bbasement\b|\broof\b|\b(?:top|highest|uppermost|lowest|bottom)\s+(?:floor|level|storey|story)\b/g;
    const out = text.match(re) || [];
    const bare = text.match(/\b(?:level|floor|storey|aras|lvl)\s*\d+\s+(?:and|vs|versus|or|with)\s+(\d+)\b/);
    if (bare && out.length === 1) out.push('level ' + bare[1]);
    return out.map(x => extractStoreyClause(x, storeys, elev)).filter(Boolean);
  }
  const NOMAT = '(no material assigned)';
  const RX_CMP = /\b(than|versus|vs|compare|compared|comparison|difference|differ)\b/, RX_CMP_ALL = new RegExp(RX_CMP.source, 'g');
  const RX_NOMAT = /\b(?:with\s+no|without(?:\s+a(?:ny)?)?|no)\s+materials?(?:\s+assigned)?\b/;

  // ═══ NL_DECODER_GUARD (prompts/NLP_DECODER_GUARD.md) — never answer a question we did not understand ═══
  // Damerau-Levenshtein ≤ 1 (substitution / insertion / deletion / adjacent swap)
  function near1(a, b) {
    if (a === b) return true;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) {
      if (a.slice(i + 1) === b.slice(i + 1)) return true;                                   // substitution
      return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);   // swap
    }
    return la > lb ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);          // insertion / deletion
  }
  const _words = o => Object.keys(o);
  const STATIC_VOCAB = (() => { const v = new Set();
    [..._words(SYNONYMS), ..._words(ALIAS), ..._words(PLURALS), ..._words(DISC_MAP), ...GLUE].forEach(w => { if (w.length >= 4) { v.add(w); if (!w.endsWith('s')) v.add(w + 's'); } });
    return v; })();
  function mineCtx(ctx) {
    const classMap = {}, extra = [];
    (ctx.classes || []).forEach(c => { if (!c) return; const k = String(c).replace(/^Ifc/i, '').toLowerCase(); classMap[k] = String(c).toLowerCase();
      const parts = String(c).replace(/^Ifc/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
      if (parts.indexOf(' ') > 0) extra.push([new RegExp('\\b' + parts.replace(/ /g, ' ') + 's?\\b', 'g'), k]); });
    const mat = new Set();
    (ctx.materials || []).forEach(m => String(m || '').toLowerCase().split(/[^a-z]+/).forEach(w => { if (w.length >= 4) mat.add(w); }));
    return { classMap, phrases: extra, mat };
  }
  function isKnown(t, M, topOk) {
    if (/^\d+(st|nd|rd|th)?$/.test(t) || FILLER.has(t) || WORDNUM[t] || DISC_MAP[t]) return true;
    if (t === 'top') return topOk;
    if (GLUE.has(t) || canon(t)) return true;
    const s = singularize(t);
    return !!(M.classMap[s] || M.mat.has(t) || M.mat.has(s));
  }
  // → { clean, tokens (normalised, typos fixed), fixes:[[from,to]], unknown:[], suggest:[[from,[w…]]] }
  function prepare(text, ctx) {
    const M = mineCtx(ctx);
    let clean = String(text || '').toLowerCase().replace(/[?.!,;:'"]/g, ' ').replace(/\s+/g, ' ').trim();
    for (const [re, to] of PHRASES.concat(M.phrases)) clean = clean.replace(re, to);
    let tokens = clean.split(' ').filter(Boolean).map(w => MALAY[w] || w);
    clean = tokens.join(' ').replace(/\bhow many\b/g, 'how many');           // 'how many' may be two Malay tokens already folded
    tokens = clean.split(' ').filter(Boolean);
    const pre = clean;   // refusal cues are read BEFORE typo-fixing: 'rooms' must not be "corrected" to 'roofs'
    const topOk = /\btop\b/.test(clean);   // G6: "top floor" is a storey (by elevation), "top" alone a rank word
    const fixes = [], unknown = [], suggest = [];
    const vocab = new Set(STATIC_VOCAB); Object.keys(M.classMap).forEach(k => vocab.add(k)); M.mat.forEach(w => vocab.add(w));
    tokens = tokens.map(t => {
      if (isKnown(t, M, topOk)) return t;
      if (t.length >= 5 && !/\d/.test(t)) {   // len>=5: 'room'→'roof' is distance 1 and would be a silent-wrong
        const c = [];
        vocab.forEach(w => { if (w[0] === t[0] || (w[1] === t[0] && w[0] === t[1])) if (near1(t, w)) c.push(w); });
        const ones = [...new Set(c.map(singularize))];
        if (ones.length === 1) { fixes.push([t, c[0]]); return c[0]; }
        if (ones.length > 1) { suggest.push([t, ones]); }
      }
      unknown.push(t); return t;
    });
    clean = tokens.join(' ');
    return { clean, pre, tokens, fixes, unknown, suggest, M };
  }
  const RX_FOLLOWUP = /^(and|also|what about|how about|then)\b/;
  const RX_VERB = /\b(how many|count|number of|tally|qty|show|list|where|find|display|highlight|select|see|view|all|cost|costs|how much|price|value|worth|budget|area|length|volume|most|least|fewest|highest|lowest|biggest|largest|smallest|common)\b/;   // G5: a follow-up with its own verb keeps it
  const RX_ACTION = /\b(hide|isolate|export|delete|remove|rename|edit|print)\b/;
  const RX_JUDGE = /\b(complian\w*|enough|should|reduce|improve|recommend\w*|advise|suggest\w*|safe|safety|legal|permit\w*|optimi[sz]e)\b/;
  const RX_REL = /\b(next to|adjacent|beside|near|supporting|supported by|connected to|inside|than|versus|vs|compare|compared|difference|differ|without|rooms?|spaces?|zones?)\b|\bwith no\b/;
  const RX_SCHED = /\b(tasks?|schedule|schedules|delayed|late|progress|month|week|next|deadline|changed|since|version)\b/;
  // ═══ NL_GUIDED G12 — Find's current selection is the scope of the question (prompts/NLP_GUIDED_CATEGORIES.md §Lend-back) ═══
  // ctx.scope = { disciplines:[raw codes], storeys:[raw storey strings], type:'IfcWall', name:'text', label? } — FACET predicates, never a guid list.
  function scopeParts(sc) {
    if (!sc) return null;
    const ds = (sc.disciplines || []).filter(Boolean), ss = (sc.storeys || []).filter(Boolean);
    const ph = a => a.map(() => '?').join(',');
    const w = [], p = [], bits = [], qw = [], qp = [];
    if (ds.length) { const c = 'discipline IN (' + ph(ds) + ')'; w.push(c); p.push(...ds); qw.push(c); qp.push(...ds); bits.push(ds.join('/')); }
    if (ss.length) { const c = 'storey IN (' + ph(ss) + ')'; w.push(c); p.push(...ss); qw.push(c); qp.push(...ss); bits.push(ss.length <= 2 ? ss.join('/') : ss.length + ' storeys'); }
    if (sc.type) { const c = 'LOWER(ifc_class) = ?', t = String(sc.type).toLowerCase(); w.push(c); p.push(t); qw.push(c); qp.push(t); bits.push(String(sc.type).replace(/^Ifc/, '')); }
    if (sc.name) { w.push('LOWER(element_name) LIKE ?'); p.push('%' + String(sc.name).toLowerCase() + '%'); bits.push('"' + sc.name + '"'); }
    if (!w.length) return null;
    return { sql: w.join(' AND '), params: p, qsql: qw.join(' AND '), qparams: qp, hasName: !!sc.name,
      disciplines: ds, storeys: ss, label: sc.label || bits.join(' · ') };
  }
  function refuse(needs, desc, extra) { return Object.assign({ kind: 'none', refuse: true, needs, desc }, extra || {}); }

  // ── Main decode ──
  // ctx.storeys (optional) = the building's distinct storey strings, for exact, any-
  // language storey resolution. Omit it and storey scoping falls back to "Level N" guess.
  // G8: a refusal carries up to 3 alternatives — built only from the user's own words + structure words, EACH decoded and answered (never a dead end)
  const ALT_NEEDS = new Set(['unknown', 'relational', 'judgment', 'data']);
  function decode(text, ctx) {
    const d = decode0(text, ctx);
    if (d && d.refuse && ALT_NEEDS.has(d.needs)) d.alts = alternatives(text, d, ctx || {});
    return d;
  }
  function alternatives(text, d, ctx) {
    const P = prepare(String(text || ''), ctx), cand = [], typed = P.pre.split(' ').filter(Boolean);   // the words AS TYPED — before the typo fix ('rooms' must not become 'roofs')
    const nouns = extractNouns(typed, P.M.classMap), disc = extractDiscipline(typed);
    let storey = extractStoreyClause(P.pre, ctx.storeys, ctx.storeyElev);
    const nl = nouns ? nouns.hits.map(h => h.label) : [];
    if (storey && (storey.noElev || /[\u2013(]/.test(storey.label) || nl.indexOf(storey.label) >= 0)) storey = null;   // "the roof" the element is not the roof storey
    const on = storey ? ' on ' + storey.label : '', dw = disc ? disc.word + ' ' : '', nn = nl.map(_plural);
    const verb = /\b(how many|count|number of|tally|total number)\b/.test(P.pre) ? 'how many ' : 'show ';
    if (d.needs === 'unknown') {
      // a did-you-mean candidate keeps the user's own sentence; otherwise only the plain question of the elements/storey they named
      // (dropping the unknown word from the sentence can change its meaning: "fire rating of the walls" is not "fire walls")
      const un = d.unknown || [], sg = (d.suggest || []).find(x => un.indexOf(x[0]) >= 0);
      if (sg && un.length === 1) sg[1].forEach(w => {   // only SLOT values (an element, a discipline, a material word) — 'plan' / 'price' are not what a typo of "planes" meant
        const isNoun = !!(canon(w) || P.M.classMap[singularize(w)]);
        if (!isNoun && !DISC_MAP[w] && !P.M.mat.has(w)) return;
        const rep = isNoun && /s$/.test(sg[0]) ? _plural(w) : w;
        cand.push(P.pre.replace(new RegExp('\\b' + sg[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b'), rep));
      });
      nn.forEach(n => cand.push(verb + n + on));
      if (!nn.length && disc) cand.push(verb + disc.word + ' elements' + on);
    } else if (d.needs === 'relational') {
      if (nn.length >= 2) cand.push('compare ' + dw + nn[0] + ' vs ' + nn[1] + on);
      nn.forEach(n => cand.push('how many ' + dw + n + on));
    } else if (d.needs === 'judgment') nn.forEach(n => cand.push('show ' + dw + n + on));
    else if (d.needs === 'data') nn.forEach(n => cand.push('how many ' + dw + n + on));
    const out = [];
    for (const q of cand) {
      if (!q || q === P.pre || out.indexOf(q) >= 0) continue;
      const r = decode0(q, ctx); if (r && !r.refuse && r.kind !== 'none') out.push(q);
      if (out.length >= 3) break;
    }
    return out;
  }
  function decode0(text, ctx) {
    ctx = ctx || {};
    // §11 P7: the caller's count expression (ProvTotals.count) so provisional walked devices stay out of every count; pure default.
    const C = ctx.countExpr || 'COUNT(*)';
    // ── G6 pre-pass on the RAW text: a name the user QUOTED or cued (named / called) is a value, not words to understand ──
    //    (G14a: no GUID here any more — an element id is `#<GlobalId prefix>`, handled by nlp.js through common/help/help_guid.js before the decoder)
    let raw = String(text || '');
    let nameV = null;
    raw = raw.replace(/(?:\b(?:named|called)\s+)?["\u201c]([^"\u201d]{1,60})["\u201d]/i, (m0, v) => { nameV = v.trim(); return ' '; });
    if (!nameV) raw = raw.replace(/\b(named|called)\s+([^\s?.,!;:]+)/i, (m0, cue, v) => { nameV = v; return ' '; });
    const P = prepare(raw, ctx), M = P.M, clean = P.clean || (nameV ? 'show' : '');   // a bare quoted name is a lookup
    if (!clean && !nameV) return { kind: 'none', desc: 'empty' };
    const rawTokens = P.tokens;
    const tokens = rawTokens.filter(w => !FILLER.has(w));

    const storey = extractStoreyClause(clean, ctx.storeys, ctx.storeyElev);
    const disc = heldDisc(extractDiscipline(rawTokens), ctx);
    const inStorey = storey ? storeyNameTokens(rawTokens, ctx.storeys) : new Set();   // G17 (1): a storey's own words are not element nouns
    const nouns = extractNouns(rawTokens.filter((t, i) => !inStorey.has(i)), M.classMap);
    // material filter, mined from the DB's own material_name words (NL_DECODER_GUARD I5)
    const matWords = rawTokens.filter(t => !canon(t) && !DISC_MAP[t] && !GLUE.has(t) && !FILLER.has(t) && !WORDNUM[t] && !/^\d/.test(t) && !M.classMap[singularize(t)] && (M.mat.has(t) || M.mat.has(singularize(t))));
    const fparts = [];   // element filters, ANDed: material words · no material · name (G6)
    if (matWords.length) fparts.push({ k: 'mat', sql: '(' + matWords.map(() => 'LOWER(material_name) LIKE ?').join(' OR ') + ')', params: matWords.map(w => '%' + w + '%'), label: 'material ' + matWords.join('/') });
    const noMat = RX_NOMAT.test(clean);
    if (noMat) fparts.push({ k: 'nomat', sql: "(material_name IS NULL OR material_name = '')", params: [], label: 'with no material assigned' });
    if (nameV) fparts.push({ k: 'name', sql: 'LOWER(element_name) LIKE ?', params: ['%' + nameV.toLowerCase() + '%'], label: 'named "' + nameV + '"' });
    const mat = fparts.length ? { sql: fparts.map(f => f.sql).join(' AND '), params: fparts.flatMap(f => f.params), label: fparts.map(f => f.label).join(' '), kinds: fparts.map(f => f.k) } : null;
    const preNoMat = noMat ? P.pre.replace(RX_NOMAT, ' ') : P.pre;   // "with no material" is a filter, not the relational "with no"

    const S = scopeParts(ctx.scope);
    if (/\b(here|these|selected|highlighted|current selection|this selection)\b/.test(P.pre) && !S)
      return refuse('scope', 'nothing is selected in Find — pick a discipline or storey there first, then ask');
    // ── GUARD: honest refusal beats a confident wrong answer ──
    // ── G5 follow-up carry: the slots the follow-up names replace the LAST answered plan's; the rest are kept (ctx.last = that plan's d.carry, memory-only in the caller) ──
    let L = null, cClean = clean, cNouns = nouns, cStorey = storey, cDisc = disc, cMat = mat;
    if (RX_FOLLOWUP.test(P.pre)) {
      if (ctx.last && ctx.last.clean) {
        L = ctx.last; cNouns = nouns || L.nouns; cStorey = storey || L.storey; cDisc = disc || L.disc; cMat = mat || L.mat;
        if (!RX_VERB.test(clean)) cClean = L.clean;   // no verb of its own → the last question's verb
      } else if (!nouns || (!storey && !disc)) return refuse('followup', 'that needs the previous question — ask it in full');
    }
    if (RX_ACTION.test(P.pre)) return refuse('action', 'actions (hide / isolate / export) are not questions — use the toolbar');
    if (RX_JUDGE.test(P.pre)) return refuse('judgment', 'that needs engineering judgment, not a data lookup — I can list the elements to review');
    // ── G6 compare: two element nouns (shared storey) OR two storeys (shared noun) → two counts; anything else with a compare cue stays relational ──
    let cmp = null;
    if (RX_CMP.test(preNoMat) && !RX_REL.test(preNoMat.replace(RX_CMP_ALL, ' '))) {
      if (nouns && nouns.count === 2) cmp = { by: 'noun', ops: nouns.hits.map(h => ({ label: h.label, sql: h.sql, params: h.params })) };
      else if (!nouns || nouns.count === 1) { const ms = storeyMentions(clean, ctx.storeys, ctx.storeyElev); if (ms.length === 2) cmp = { by: 'storey', ops: ms.map(m => ({ label: m.label, sql: m.sql, params: m.params, noElev: m.noElev })) }; }
    }
    if (!cmp && RX_CMP.test(preNoMat) && !RX_REL.test(preNoMat.replace(RX_CMP_ALL, ' ')))
      return refuse('relational', 'a comparison needs two sides — two elements ("doors vs windows") or two storeys ("level 1 vs level 2")');
    if (!cmp && (RX_REL.test(preNoMat) || (/\bwith\b/.test(preNoMat) && !noMat && nouns && nouns.count >= 2))) return refuse('relational', 'relations between elements (next to / with / more than / rooms) are not answered by rules yet');
    if (RX_SCHED.test(P.pre)) return refuse('schedule', 'schedule / change questions are not answered by rules yet');
    if (P.unknown.length) return refuse('unknown', 'did not understand ' + P.unknown.map(u => '"' + u + '"').join(', ') + (P.suggest.length ? ' — did you mean ' + P.suggest.map(x => x[1].join(' / ')).join('; ') + '?' : ''), { unknown: P.unknown, suggest: P.suggest });
    if ((cStorey && cStorey.noElev) || (cmp && cmp.ops.some(o => o.noElev))) return refuse('data', 'this file has no elevation for every storey, so the top / bottom floor cannot be known — name the storey, e.g. "level 3"');
    if (L && !nouns && !storey && !disc && !mat) return refuse('followup', 'say what to change from "' + L.desc + '" — a storey, an element or a discipline');   // after the unknown-word check: "and the blorps" names the word it did not know
    const fixNote = P.fixes.length ? '  (read ' + P.fixes.map(f => '"' + f[0] + '" as "' + f[1] + '"').join(', ') + ')' : '';
    // a typed slot that CONTRADICTS the selection is a question for the user, never a silent override
    if (S) {
      if (cDisc && S.disciplines.length && cDisc.codes.some(c => S.disciplines.indexOf(c) < 0))
        return refuse('choose', 'Find has ' + S.disciplines.join('/') + ' selected but you typed ' + cDisc.word + ' — which one?',
          { choose: [{ label: 'keep the selection: ' + S.label, scope: true }, { label: 'ask building-wide: ' + cDisc.word, scope: false }] });
      if (cStorey && !cStorey.negate && cStorey.matched && S.storeys.length && !cStorey.matched.some(m => S.storeys.indexOf(m) >= 0))
        return refuse('choose', 'Find has ' + S.storeys.join('/') + ' selected but you typed ' + cStorey.label + ' — which one?',
          { choose: [{ label: 'keep the selection: ' + S.label, scope: true }, { label: 'ask building-wide: ' + cStorey.label, scope: false }] });
    }
    const _d = decodePlan(text, ctx, { clean: cStorey && cStorey.byElev ? cClean.replace(RX_TOPFLOOR, ' ') : cClean, rawTokens, tokens, storey: cStorey, disc: cDisc, nouns: cNouns, mat: cMat, C, S, cmp, noMat });
    // an answered plan carries its parsed slots (plain data, never rows) so the NEXT question can be a follow-up; a breakdown has nothing to carry
    if (_d && _d.kind !== 'none' && cDisc && cDisc.missing && _d.desc) _d.desc += ' (this file has no ' + cDisc.missing.join(' or ') + ')';   // G18 (8) rule 1: a named discipline the file lacks is SAID in the answer
    if (_d && _d.kind !== 'none' && _d.kind !== 'group' && _d.kind !== 'compare') _d.carry = { desc: _d.desc, clean: cClean, nouns: cNouns, storey: cStorey, disc: cDisc, mat: cMat };
    if (_d && _d.kind !== 'none' && L) _d.desc += ' (follow-up of: ' + L.desc + ')';
    if (_d && _d.kind !== 'none' && fixNote) _d.desc += fixNote;
    if (_d && _d.kind !== 'none' && S) { _d.desc += ' \u00b7 in ' + S.label; _d.scope = S.label; }
    return _d;
  }

  function decodePlan(text, ctx, X) {
    const { clean, rawTokens, tokens, storey, disc, nouns, mat, C, S, cmp, noMat } = X;
    // ── G6 COMPARE: one UNION ALL of the two counts, shared filters on both sides ──
    if (cmp) {
      const sh = [], sp = [], bits = [];
      if (cmp.by === 'storey' && nouns) { sh.push(nouns.sql); sp.push(...nouns.params); bits.push(nouns.label); }
      if (cmp.by === 'noun' && storey) { sh.push(storey.sql); sp.push(...storey.params); bits.push(storey.label); }
      if (mat) { sh.push(mat.sql); sp.push(...mat.params); bits.push(mat.label); }
      if (disc) { pushDisc(sh, sp, disc); bits.push(disc.word); }
      if (S) { sh.push(S.sql); sp.push(...S.params); }
      const params = [];
      const sql = cmp.ops.map(o => { params.push(o.label, ...o.params, ...sp); return `SELECT ? AS label, ${C} AS count FROM elements_meta WHERE ` + [o.sql].concat(sh).join(' AND '); }).join(' UNION ALL ');
      return { kind: 'compare', desc: 'compare ' + cmp.ops.map(o => o.label).join(' vs ') + (bits.length ? ' ' + bits.join(' ') : ''), sql, params };
    }
    const isCost = /\b(cost|costs|how much|price|priced|value|worth|budget|expensive)\b/.test(clean);
    const isCount = /\b(how many|count|number of|tally|total number|quantity of|qty)\b/.test(clean);
    const isList = /\b(show|list|where|find|display|highlight|select|see|view)\b/.test(clean) || /\ball\b/.test(clean);
    const rankM = clean.match(/\b(most|least|fewest|highest|lowest|biggest|largest|smallest|top(?!\s+(?:floor|level|storey|story))|commonest|common|predominant)\b/);
    const dimM = clean.match(/\b(area|length|volume)\b/);

    // ── G6 MATERIAL breakdown ("walls by material", "what material are the columns") — NULL is its own row, never dropped ──
    if (/\bmaterials?\b/.test(clean) && !noMat && !(mat && mat.kinds.indexOf('mat') >= 0)) {
      const where = [], params = [], bits = [];
      if (nouns) { where.push(nouns.sql); params.push(...nouns.params); bits.push(nouns.label); }
      if (mat) { where.push(mat.sql); params.push(...mat.params); bits.push(mat.label); }
      if (disc) { pushDisc(where, params, disc); bits.push(disc.word); }
      if (storey) { where.push(storey.sql); params.push(...storey.params); bits.push(storey.label); }
      if (S) { where.push(S.sql); params.push(...S.params); }
      return { kind: 'group', unit: 'materials', desc: 'materials' + (bits.length ? ' of ' + bits.join(' ') : ''),
        sql: `SELECT COALESCE(NULLIF(material_name, ''), '${NOMAT}') AS material, ${C} AS count FROM elements_meta` + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' GROUP BY 1 ORDER BY count DESC', params };
    }
    // meta breakdowns (no specific noun)
    if (!nouns && /\bdisciplines?\b/.test(clean)) {
      return { kind: 'group', unit: 'disciplines', desc: 'disciplines breakdown',
        sql: 'SELECT discipline, ' + C + ' AS count FROM elements_meta' + (S ? ' WHERE ' + S.sql : '') + ' GROUP BY discipline ORDER BY count DESC', params: S ? S.params.slice() : [] };
    }
    if (!nouns && !rankM && /\b(stor(e?ys?|ies)|floors?|levels?)\b/.test(clean) && !storey) {
      return { kind: 'group', unit: 'storeys', desc: 'storeys breakdown',
        sql: 'SELECT storey, ' + C + ' AS count FROM elements_meta' + (S ? ' WHERE ' + S.sql : '') + ' GROUP BY storey ORDER BY count DESC', params: S ? S.params.slice() : [] };
    }

    const wantsFloorRank = /\b(floor|level|storey|story)\b/.test(clean);
    // ── RANK / superlative ──
    // valid when: ranks floors (needs a noun), OR ranks element types (element/type/common/most + no floor)
    if (rankM && (wantsFloorRank ? nouns : (nouns || /\b(element|type|common)\b/.test(clean)))) {
      const dir = /\b(least|fewest|lowest|smallest)\b/.test(clean) ? 'ASC' : 'DESC';
      const where = [], params = [];
      if (nouns) { where.push(nouns.sql); params.push(...nouns.params); }
      if (mat) { where.push(mat.sql); params.push(...mat.params); }
      if (disc) { pushDisc(where, params, disc); }
      if (S) { where.push(S.sql); params.push(...S.params); }
      const w = where.length ? ' WHERE ' + where.join(' AND ') : '';
      const dim = wantsFloorRank ? 'storey' : 'ifc_class';
      const desc = `${dir === 'ASC' ? 'fewest' : 'most'} ${nouns ? nouns.label : 'elements'} by ${dim === 'ifc_class' ? 'class' : dim}`;   // Augmented Display finding 4: the plan says "class", not the column name
      if (dir === 'ASC' && dim === 'storey') {   // NL_DECODER_GUARD I7: a storey with NONE is the fewest — include zero-count storeys
        const w2 = where.length ? where.join(' AND ') + ' AND storey IS NOT NULL' : 'storey IS NOT NULL';
        return { kind: 'rank', desc, dim,
          sql: `SELECT label, count FROM (SELECT storey AS label, ${C} AS count FROM elements_meta WHERE ${w2} GROUP BY storey ` +
               `UNION ALL SELECT storey, 0 FROM (SELECT DISTINCT storey FROM elements_meta WHERE storey IS NOT NULL${S ? ' AND ' + S.sql : ''}) WHERE storey NOT IN ` +
               `(SELECT storey FROM elements_meta WHERE ${w2})) ORDER BY count ASC LIMIT 1`, params: params.concat(S ? S.params : [], params),
          totalSql: `SELECT COUNT(*) FROM elements_meta WHERE ${w2}`, totalParams: params.slice() };
      }
      return { kind: 'rank', desc, dim,
        sql: `SELECT ${dim} AS label, ${C} AS count FROM elements_meta${w} GROUP BY ${dim} ORDER BY count ${dir} LIMIT 1`, params };
    }

    // ── COST — which elements the sentence means; the PRICE is not decoded here. §COST_ONE_BASIS (owner 2026-11-22): the cost of a model is
    //    rate x quantity in the rate's own unit, one pricing for every readout (nf_highlight_cost.js A.costBasis), so the plan carries the guids only.
    if (isCost && !dimM) {
      const where = [], params = []; let scope = 'total building';
      if (nouns) { where.push(nouns.sql); params.push(...nouns.params); scope = nouns.label; }
      if (mat) { where.push(mat.sql); params.push(...mat.params); scope += ' ' + mat.label; }
      if (disc) { pushDisc(where, params, disc); scope = disc.word; }
      if (storey) { where.push(storey.sql); params.push(...storey.params); scope += ' ' + storey.label; }
      if (S) { where.push(S.sql); params.push(...S.params); }
      const w = where.length ? ' WHERE ' + where.join(' AND ') : '';
      return { kind: 'cost', desc: scope === 'total building' ? 'total building cost' : 'cost of ' + scope,
        sql: 'SELECT guid FROM elements_meta' + w, params, whereSql: w };
    }

    // ── REAL QTO dimension (area M2 / length M / volume M3) from extracted qty ──
    if (dimM && !isCount) {
      if (mat) return refuse('relational', 'quantities by ' + (mat.kinds.indexOf('mat') >= 0 || mat.kinds.indexOf('nomat') >= 0 ? 'material' : 'name') + ' are not answered by rules yet (qto_cache has no element rows)');
      if (S && S.hasName) return refuse('relational', 'quantities cannot be scoped by a name filter (qto_cache has no element names)');
      const dim = dimM[1], uom = UOM[dim];
      // G14c: no M3 take-off, but the file holds the meshes (ctx.canDeriveVolume) → a DERIVED plan; the caller runs BimMeshVolume.derive (decoder stays pure, no geometry)
      if (uom === 'M3' && ctx.canDeriveVolume && Array.isArray(ctx.qtoUoms) && ctx.qtoUoms.indexOf('M3') < 0) {
        const where = [], params = []; let scope = '';
        if (nouns) { where.push(nouns.sql); params.push(...nouns.params); scope = ' of ' + nouns.label; }
        if (disc) { pushDisc(where, params, disc); scope = ' of ' + disc.word; }
        if (storey) { where.push(storey.sql); params.push(...storey.params); scope += ' ' + storey.label; }
        if (S) { where.push(S.sql); params.push(...S.params); }
        return { kind: 'derived', dim: 'volume', uom, desc: `total volume${scope} (derived from the element meshes)`,
          guidSql: 'SELECT guid FROM elements_meta' + (where.length ? ' WHERE ' + where.join(' AND ') : ''), guidParams: params };
      }
      // G7: a quantity the file does not hold is said so — never a missing-table throw, never "0 m³" for absent data. ctx.qtoUoms = DISTINCT uom in qto_cache ([] = no table); omitted = unknown (old path).
      if (Array.isArray(ctx.qtoUoms) && ctx.qtoUoms.indexOf(uom) < 0)
        return refuse('data', 'this building has no ' + dim + ' quantities' + (ctx.qtoUoms.length ? '' : ' (no quantity take-off in the file)') + ' — counts work, e.g. "how many ' + (nouns ? nouns.label.split(' + ')[0].replace(/s?$/, 's') : 'walls') + '"', { dim });
      const where = ['uom = ?'], params = [uom]; let scope = '';
      if (nouns) { where.push(nouns.sql); params.push(...nouns.params); scope = ' of ' + nouns.label; }
      if (disc) { pushDisc(where, params, disc); scope = ' of ' + disc.word; }
      if (storey) { where.push(storey.sql); params.push(...storey.params); scope += ' ' + storey.label; }
      if (S) { where.push(S.qsql); params.push(...S.qparams); }
      return { kind: 'qto', uom, dim, desc: `total ${dim}${scope}`,
        sql: 'SELECT ROUND(SUM(qty)) AS qty, SUM(element_count) AS elems FROM qto_cache WHERE ' + where.join(' AND '), params };
    }

    // ── COUNT / SHOW / default ──
    if (nouns || storey || disc || mat || isCount || isList) {   // with a scope, a bare verb ("how many") counts the selection
      const where = [], params = [], descBits = [];
      if (nouns) { where.push(nouns.sql); params.push(...nouns.params); descBits.push(nouns.label); }
      if (mat) { where.push(mat.sql); params.push(...mat.params); descBits.push(mat.label); }
      if (disc) { pushDisc(where, params, disc); descBits.push(disc.word); }
      if (storey) { where.push(storey.sql); params.push(...storey.params); descBits.push(storey.label); }
      if (!where.length && !S) return { kind: 'none', desc: 'no element/scope recognised in "' + clean + '"' };
      if (S) { where.push(S.sql); params.push(...S.params); }
      const w = ' WHERE ' + where.join(' AND ');
      const label = descBits.join(' ');
      if (isCount && !isList) {
        return { kind: 'count', desc: 'count ' + label,
          sql: 'SELECT ifc_class, ' + C + ' AS count FROM elements_meta' + w + ' GROUP BY ifc_class ORDER BY count DESC', params };
      }
      return { kind: 'list', desc: 'show ' + label,
        sql: 'SELECT guid, ifc_class, element_name, storey FROM elements_meta' + w + ' ORDER BY ifc_class LIMIT 500', params,
        guidSql: 'SELECT guid FROM elements_meta' + w, guidParams: params.slice(),   // ALL matches → 3D highlight (table stays capped at 500)
        countSql: 'SELECT ' + C + ' AS n FROM elements_meta' + w, countParams: params.slice() };
    }

    return { kind: 'none', desc: 'no match for "' + clean + '"' };
  }

  // ── Run a decoded plan + format for the UI. Single source of truth (browser + tests).
  // exec(sql, params) must return sql.js shape: [{ columns:[...], values:[[...]] }] (or []).
  function formatResult(d, exec, opts) {
    opts = opts || {};
    const cur = opts.cur || 'RM', cur2 = opts.cur2 || 'USD', rate = opts.rate || 3.91;
    const fmt = n => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
    const run = (sql, p) => { const r = exec(sql, p || []); return (r && r[0]) ? r[0] : { columns: [], values: [] }; };
    if (!d || d.kind === 'none') return { kind: 'none', summary: '', guids: [], table: { cols: [], vals: [] } };
    // G14c: a derived plan is NOT computed here (no geometry in the decoder) — the caller runs BimMeshVolume.derive, then formatDerived
    if (d.kind === 'derived') return { kind: 'derived', derive: true, guids: [], summary: `not computed — ${d.desc} needs the mesh derivation (mesh_volume.js)`, table: { cols: [], vals: [] } };

    if (d.kind === 'qto') {
      const v = (run(d.sql, d.params).values[0]) || [0, 0];
      const unit = { M2: 'm²', M: 'm', M3: 'm³' }[d.uom] || '';
      if (!v[1]) return { kind: 'qto', guids: [], summary: `No results — ${d.desc}`, table: { cols: ['quantity', 'elements'], vals: [] } };   // G7: no matching take-off rows ≠ "0 m"
      return { kind: 'qto', guids: [], summary: `${fmt(v[0])} ${unit} — ${d.desc}`,
        table: { cols: ['quantity', 'elements'], vals: [[fmt(v[0]) + ' ' + unit, fmt(v[1] || 0)]] } };
    }
    if (d.kind === 'compare') {   // G6
      const r = run(d.sql, d.params), a = r.values[0] || ['?', 0], b = r.values[1] || ['?', 0], df = (a[1] || 0) - (b[1] || 0);
      return { kind: 'compare', guids: [], summary: `${a[0]} ${fmt(a[1])} · ${b[0]} ${fmt(b[1])} (${df === 0 ? 'equal' : (df > 0 ? a[0] : b[0]) + ' +' + fmt(Math.abs(df))}) — ${d.desc}`,
        table: { cols: r.columns, vals: r.values } };
    }
    if (d.kind === 'rank') {
      const r = run(d.sql, d.params), v = r.values[0] || [null, 0];
      // nothing of that kind anywhere → say so, never name a storey (DESC: a top of 0 means the same)
      const none = d.totalSql ? !((run(d.totalSql, d.totalParams).values[0] || [0])[0]) : !v[1];
      if (none) return { kind: 'rank', guids: [], summary: `No results — none in this building (${d.desc})`, table: { cols: r.columns, vals: r.values } };
      // Augmented Display finding 4: a class answer is NAMED in the decoder's own class wording (what D.noun is built on), never the raw IFC name ("IfcFlowFitting" was read aloud "if flow fitting"); the table cell stays the raw data
      return { kind: 'rank', guids: [], summary: `${v[0] == null ? '—' : (d.dim === 'ifc_class' ? _humClass(v[0]) : v[0])} — ${d.desc} (${fmt(v[1])})`,
        table: { cols: r.columns, vals: r.values } };
    }
    if (d.kind === 'list') {
      const n = ((run(d.countSql, d.countParams).values[0]) || [0])[0] || 0;
      const g = run(d.guidSql, d.guidParams);                 // ALL matching guids for highlight
      const guids = g.columns.length ? g.values.map(x => x[0]) : [];
      const r = run(d.sql, d.params);                          // first 500 for the table
      return { kind: 'list', guids,
        summary: n ? `${fmt(n)} — ${d.desc}` : `No results — ${d.desc}`, table: { cols: r.columns, vals: r.values } };
    }
    // count / group
    const r = run(d.sql, d.params), ci = r.columns.indexOf('count');
    if (d.kind === 'group' && d.unit === 'materials') {   // G6: headline = distinct materials; the no-material count is said, never dropped
      const nm = r.values.find(x => x[0] === NOMAT), n = r.values.filter(x => x[0] != null && x[0] !== NOMAT).length;
      const tail = nm ? ` · ${fmt(nm[1])} with no material assigned` : '';
      return { kind: 'group', guids: [], summary: r.values.length ? `${fmt(n)} material${n === 1 ? '' : 's'}${tail} — ${d.desc}` : `No results — ${d.desc}`, table: { cols: r.columns, vals: r.values } };
    }
    if (d.kind === 'group' && d.unit) {   // NL_DECODER_GUARD I6: headline = number of groups, not elements
      const n = r.values.filter(x => x[0] != null).length;
      return { kind: 'group', guids: [], summary: n ? `${fmt(n)} ${n === 1 ? _singularUnit(d.unit) : d.unit}` : `No results — ${d.desc}`, table: { cols: r.columns, vals: r.values } };   // Talk film finding 4: "1 storey", not "1 storeys"
    }
    const tot = ci >= 0 ? r.values.reduce((s, x) => s + (x[ci] || 0), 0) : r.values.length;
    return { kind: d.kind, guids: [], summary: tot ? `${fmt(tot)} — ${d.desc}` : `No results — ${d.desc}`,
      table: { cols: r.columns, vals: r.values } };
  }

  // ═══ NL_GUIDED G11 — suggested questions with live answers (prompts/NLP_GUIDED_CATEGORIES.md §Suggested questions) ═══
  // PURE. suggest() makes CANDIDATE questions from the building's own words (no SQL, no model); previewOf() is the SAME answer the tap gives.
  // ctx: classCounts {IfcDoor: 135,…} (only classes with rows), storeyCounts {'Level 2': 1783,…}, cellCounts {'IfcDoor\u0001Level 2': 39,…} (class×storey with rows — without it no class-on-storey question is made), qtoUoms + qtoCells (G7: DISTINCT uom; class×uom take-off rows), usage {question: n}, plus decode's own ctx.
  const _fmtN = n => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
  function _singularUnit(u) { return /[^aeiou]ies$/.test(u) ? u.slice(0, -3) + 'y' : u.replace(/s$/, ''); }   // 'storeys' -> 'storey', 'disciplines' -> 'discipline' (the inverse of _plural)
  function _plural(w) { return /s$/.test(w) ? w : w + 's'; }
  function _humClass(c) { return String(c).replace(/^Ifc/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(); }
  function suggest(prefix, ctx, opts) {
    ctx = ctx || {}; opts = opts || {};
    const max = opts.max || 8, usage = ctx.usage || {};
    const cc = ctx.classCounts || {}, sc = ctx.storeyCounts || {};
    const typed = String(prefix || '').trim().length > 0, cells = ctx.cellCounts || {};
    const qc = ctx.qtoCells || {};   // G7: {'IfcSlab\u0001M2': rows} — a quantity is offered only for a class that HAS take-off rows in that unit (members are lengths, not areas)
    // nothing typed → the biggest classes; something typed → search ALL classes ("do" must find doors even when doors are not in the top 12)
    const classes = Object.keys(cc).filter(c => cc[c] > 0).sort((a, b) => cc[b] - cc[a]).slice(0, typed ? 400 : 12);
    const storeys = Object.keys(sc).filter(x => sc[x] > 0 && !/unknown/i.test(x)).sort((a, b) => sc[b] - sc[a]).slice(0, 3);
    const out = [], seen = new Set();
    const add = (q, kind) => { if (!seen.has(q)) { seen.add(q); out.push({ q, kind }); } };
    add('what is the most common element', 'rank'); add('what disciplines are there', 'group'); add('how many storeys', 'group');
    classes.forEach((c, i) => {
      const w = _plural(_humClass(c));
      add('how many ' + w, 'count'); add('show ' + w, 'list');
      if (i < 4) { add('which floor has the most ' + w, 'rank'); add('total cost of ' + w, 'cost'); if (qc[c + '\u0001M2']) add('total area of ' + w, 'qto'); else if (qc[c + '\u0001M']) add('total length of ' + w, 'qto'); }
      if (i < 3 || typed) storeys.slice(0, 2).forEach(st => { if (cells[c + '\u0001' + st] > 0) add(w + ' on ' + st, 'list'); });   // only cells that HAVE rows — a class on a storey it is not on is a dead end
    });
    // prefix filter: the last typed token must START a word of the question; earlier typed tokens must appear whole
    const p = String(prefix || '').toLowerCase().replace(/[?.!,;:'"]/g, ' ').trim().split(/\s+/).filter(Boolean);
    const keep = out.filter(x => {
      if (!p.length) return true;
      const ws = x.q.toLowerCase().split(/\s+/), last = p[p.length - 1];
      return p.slice(0, -1).every(t => ws.indexOf(t) >= 0) && ws.some(w => w.indexOf(last) === 0);
    });
    // only questions the decoder ANSWERS (never suggest a dead end); most-used first, then the generation order (biggest classes first)
    const ok = keep.filter(x => { const d = decode(x.q, ctx); return d && d.kind !== 'none'; });
    ok.sort((a, b) => (usage[b.q] || 0) - (usage[a.q] || 0));
    return ok.slice(0, max);
  }
  // → { text, kind } | null. Same decode + SQL as the tap. Counts / rank / group / qto / list-COUNT only — a cost is priced lazily elsewhere (never previewed),
  //   a list shows its count with no guid fetch. null = nothing to show beside the question.
  function previewOf(q, ctx, exec) {
    const d = decode(q, ctx);
    if (!d || d.kind === 'none' || d.kind === 'cost' || d.kind === 'derived') return null;   // G14c: a derived volume reads geometry — never previewed
    try {
      if (d.kind === 'list') {
        const r = exec(d.countSql, d.countParams || []), n = (r && r[0] && r[0].values[0] && r[0].values[0][0]) || 0;
        return { text: n ? `${_fmtN(n)} — ${d.desc}` : `No results — ${d.desc}`, kind: 'list' };
      }
      return { text: formatResult(d, exec, {}).summary, kind: d.kind };
    } catch (e) { return null; }
  }

  // G14c: the answer for a derived plan from r = BimMeshVolume.derive(...) = {vol, n, closed, open, missing}. Pure (numbers in, text out). Gate: any open mesh → refused with the counts.
  function formatDerived(d, r) {
    const fmt = n => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 }), meshes = r.closed + r.open;
    const no = (summary, refuse) => ({ kind: 'derived', refuse: !!refuse, needs: refuse ? 'data' : undefined, guids: [], summary, table: { cols: ['volume (derived)', 'closed meshes', 'open meshes', 'no mesh'], vals: [] } });
    const ds = String(d.desc).replace(' (derived from the element meshes)', ''), noMesh = n => `${fmt(n)} element${n === 1 ? ' has' : 's have'} no mesh`;
    if (!r || !r.n) return no(`No results — ${ds}`);
    if (r.open) return no(`volume not derived: ${fmt(r.open)} of ${fmt(meshes)} meshes are not closed or inconsistently wound (${fmt(r.closed)} closed${r.missing ? '; ' + noMesh(r.missing) : ''}) — a mesh volume is only true for closed, consistently wound meshes · ${ds}`, true);
    if (!r.closed) return no(`volume not derived: none of the ${fmt(r.n)} elements has a mesh · ${ds}`, true);
    const miss = r.missing ? `; ${noMesh(r.missing)}, not counted` : '';
    return { kind: 'derived', refuse: false, guids: [], value: r.vol,
      summary: `${fmt(r.vol)} m³ — ${ds} · derived from geometry, not from the take-off (${fmt(r.closed)} closed meshes${miss})`,
      table: { cols: ['volume (derived)', 'closed meshes', 'open meshes', 'no mesh'], vals: [[Number(r.vol).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' m³', fmt(r.closed), fmt(r.open), fmt(r.missing)]] } };
  }

  // G13: the ONE building context both callers (NL bar, Find ▸ Ask) use — mined from the loaded DB through exec(sql) (sql.js result shape). Pure: no DOM, no state.
  function ctxFrom(exec) {
    const q = sql => { try { const r = exec(sql); return r && r[0] ? r[0].values : []; } catch (e) { return []; } };
    const ctx = { storeys: [], classes: [], materials: [], classCounts: {}, storeyCounts: {}, cellCounts: {}, hasQto: false, qtoUoms: [], qtoCells: {}, storeyElev: {}, canDeriveVolume: false };
    q('SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY ifc_class').forEach(r => { ctx.classCounts[r[0]] = r[1]; ctx.classes.push(r[0]); });
    q('SELECT storey, COUNT(*) FROM elements_meta WHERE storey IS NOT NULL GROUP BY storey').forEach(r => { ctx.storeyCounts[r[0]] = r[1]; ctx.storeys.push(r[0]); });
    q('SELECT ifc_class, storey, COUNT(*) FROM elements_meta WHERE storey IS NOT NULL GROUP BY ifc_class, storey').forEach(r => { ctx.cellCounts[r[0] + '\u0001' + r[1]] = r[2]; });
    q('SELECT discipline, COUNT(*) FROM elements_meta WHERE discipline IS NOT NULL GROUP BY discipline').forEach(r => { (ctx.discCounts = ctx.discCounts || {})[r[0]] = r[1]; });   // G18 (8) rule 1: which disciplines the file holds (an answer to two names says the missing one)
    ctx.materials = q('SELECT DISTINCT material_name FROM elements_meta WHERE material_name IS NOT NULL').map(r => r[0]);
    ctx.hasQto = q("SELECT 1 FROM sqlite_master WHERE name='qto_cache'").length > 0;
    ctx.qtoUoms = q('SELECT DISTINCT uom FROM qto_cache').map(r => r[0]);   // G7: [] = no take-off → said so
    ctx.canDeriveVolume = q("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('component_geometries', 'element_instances')").map(r => r[0])[0] === 2;   // G14c: meshes in THIS db (a split _meta.db has none → false)
    q('SELECT ifc_class, uom, COUNT(*) FROM qto_cache GROUP BY ifc_class, uom').forEach(r => { ctx.qtoCells[r[0] + '\u0001' + r[1]] = r[2]; });   // suggest offers only units a class HAS
    q("SELECT name, center_z FROM spatial_structure WHERE type = 'IfcBuildingStorey' AND center_z IS NOT NULL").forEach(r => { ctx.storeyElev[r[0]] = r[1]; });   // G6 top floor
    return ctx;
  }

  const api = { decode, formatResult, formatDerived, suggest, previewOf, ctxFrom, SYNONYMS, DISC_MAP, singularize, noun: c => _plural(_humClass(c)), humanClass: _humClass,   // G17 (1): the ONE class wording (suggest's own), used by the NL tab's tree
    scopeLabel: sc => { const p = scopeParts(sc); return p ? p.label : ''; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BimDecoder = api;
})(typeof window !== 'undefined' ? window : null);
