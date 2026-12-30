// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B1 BUILD SPEC" (bim-ootb #3244; owner B1-Q1 = A:
//   hand comments stay in the files, the generator rewrites only the sites around them; B1-Q2 = yes: ONE `v` per module, inline literals
//   included; B1-Q3 = the order edges a person confirmed are `deps`, call-time edges are `uses` on the tool's evidence alone).
// ISSUE: in an app with a committed `<app>/modules.json` the manifest is the SOURCE of its module lists: every script tag of its pages,
//   every 'file?v=N' literal in its loaders and inline page scripts, its sw.js PRECACHE_ASSETS and CACHE_VERSION are WRITTEN from it.
//   A hand edit to one of those sites is refused by --check (W-MANIFEST-ROUNDTRIP), with the file, the line and what to run.
// WHAT:  serialize (canonical, one record per line) · expand (B1 manifest -> the B0 shape, so B0's regenerate/checkOrder are reused) ·
//        write (manifest + the files' hand-kept text -> new file texts; a tag or precache entry added to / removed from the manifest is
//        inserted / removed on its own line) · check · init (one-time, from today's files) · the owner / witnesses extractors.
//        Dev-side only: no page, loader or sw.js names modules.json, and it is not precached (claim C12).
// B4-HASH (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B4-HASH BUILD SPEC"; bim-ootb #3397): write() also computes every `?v=` (the first 8 hex of the SHA-256 of the file's bytes, children first),
//   steps CACHE_VERSION when the code of a site in the app's own folder changed (opts.raise), and check() refuses a stale code naming the file, the page:line and the command. No `v` in modules.json.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const P = path.posix;
const GM = () => require('../gen_manifest.js');   // lazy: gen_manifest requires this file too

// No `witnesses` key (owner B-3 REVISED 2026-11-19, bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §B-3R SPEC; #3326): a stored copy went stale with every new
//   test anywhere and failed C15 on test-only PRs. witnessesOf() below answers when asked; serialize() drops a leftover key, so --write cleans an old line.
const MOD_KEYS = ['load', 'lazyGroup', 'precache', 'deps', 'uses', 'notDeps', 'owner'];
// WO-1 (bim-compiler prompts/MOBILE_PERF.md "WO-1"): two OPTIONAL module fields, both or neither: `"phone": false` = a phone must not load this file; `"phoneGroup"` = which desktop-only
//   feature group it belongs to (scripts/phone_census.js reads them; no page, loader or sw.js list changes because of them in WO-1).
const PHONE_GROUPS = ['film', 'still', 'filmsound', 'import', 'export', 'fourd', 'grid2d', 'civil', 'rules', 'section', 'hq'];
// §AD-ALIGN J1 (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md): `layer` = what the file IS, the ONE declaration a checker reads (scripts/lib/engine_literals.js: the
//   engine files). OPTIONAL (a row without it is counted, never refused), on a module row or a page's inline row. No page, loader or sw.js list changes because of it.
const LAYERS = ['engine', 'model', 'callout', 'process', 'overlay', 'plugin', 'dev'];
const MOD_KEYS_OUT = MOD_KEYS.concat(['phone', 'phoneGroup', 'layer']);
// B4-HASH (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B4-HASH BUILD SPEC" §2): NO `v` at module or site level. The `?v=` code of a file is computed when the
//   lists are written (the first 8 hex of the SHA-256 of the file's bytes) and the pages hold it; `pin` (the service-worker register lines) keeps the literal the file has.
const SITE_KEYS = ['kind', 'as', 'onerror', 'q', 'pin', 'keep'];   // B3-OUT-Q1: `keep` = the tag's other attributes, verbatim
const INLINE_KEYS = ['deps', 'uses', 'notDeps'];
const INLINE_KEYS_OUT = INLINE_KEYS.concat(['layer']);
const FORCING = new Set(['load', 'load-guarded', 'import']);
const BEGIN_TAGS = /<!-- §MANIFEST:BEGIN (\S+) tags\b[^\n]*-->/, END_TAGS = /<!-- §MANIFEST:END (\S+) tags -->/;
const BEGIN_TAGS_G = new RegExp(BEGIN_TAGS.source, 'g'), END_TAGS_G = new RegExp(END_TAGS.source, 'g');
// WO-33: the block of early-fetch hints (`hint` sites) sits between its own marker pair, in the page head
const BEGIN_HINTS = /<!-- §MANIFEST:BEGIN (\S+) hints\b[^\n]*-->/g, END_HINTS = /<!-- §MANIFEST:END (\S+) hints -->/g;
const BEGIN_PRE = /\/\/ §MANIFEST:BEGIN precache\b/, END_PRE = /\/\/ §MANIFEST:END precache\b/;
const SCHEMA = { type: 'object', additionalProperties: false,
  required: ['app', 'schema', 'sw', 'cacheVersion', 'depsDeclared', 'depsReview', 'modules', 'inline', 'order', 'precacheOrder'],
  properties: {
    app: { type: 'string' }, schema: { const: 1 }, sw: { type: 'string' }, cacheVersion: { type: 'string', pattern: '^v\\d+$' }, depsDeclared: { type: 'boolean' },
    depsReview: { type: 'object', additionalProperties: false, required: ['by', 'on', 'tool'], properties: { by: { type: 'string' }, on: { type: 'string' }, tool: { type: 'string' } } },
    modules: { type: 'object', minProperties: 1, additionalProperties: { type: 'object', additionalProperties: false, required: MOD_KEYS, properties: {
      load: { enum: ['boot', 'lazy'] }, lazyGroup: { type: ['string', 'null'] }, precache: { type: 'boolean' },
      deps: { type: 'array', items: { type: 'string' } }, uses: { type: 'array', items: { type: 'string' } }, notDeps: { type: 'array', items: { type: 'string' } },
      owner: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' }, minItems: 2 }] },
      phone: { const: false }, phoneGroup: { enum: PHONE_GROUPS }, layer: { enum: LAYERS } },
      dependencies: { phone: ['phoneGroup'], phoneGroup: ['phone'] } } },
    inline: { type: 'object', additionalProperties: { type: 'object', additionalProperties: false, required: INLINE_KEYS, properties: {
      deps: { type: 'array', items: { type: 'string' } }, uses: { type: 'array', items: { type: 'string' } }, notDeps: { type: 'array', items: { type: 'string' } }, layer: { enum: LAYERS } } } },
    order: { type: 'object', additionalProperties: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['kind', 'as'], properties: {
      kind: { enum: ['tag', 'asset', 'inline', 'lazy', 'desk', 'hint'] }, as: { type: 'string', minLength: 1 }, onerror: { type: 'string' }, q: { enum: ['"', '`'] }, pin: { const: true }, keep: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 } } } } },
    precacheOrder: { type: 'array', minItems: 1, items: { type: 'string' } } } };

const sourceFile = app => app + '/modules.json';
const hasSource = (root, app) => fs.existsSync(path.join(root, sourceFile(app)));
const pick = (o, keys) => { const r = {}; for (const k of keys) if (o[k] !== undefined) r[k] = o[k]; return r; };
const sortKeys = o => Object.keys(o).sort();

/** The ONE spelling of a manifest: fixed key order, one record per line, so two sessions that add different modules merge cleanly. */
function serialize(m) {
  const L = [];
  L.push('{');
  L.push(` "app": ${JSON.stringify(m.app)}, "schema": ${JSON.stringify(m.schema)}, "sw": ${JSON.stringify(m.sw)}, "cacheVersion": ${JSON.stringify(m.cacheVersion)}, "depsDeclared": ${JSON.stringify(m.depsDeclared)},`);
  L.push(` "depsReview": ${JSON.stringify(pick(m.depsReview, ['by', 'on', 'tool']))},`);
  const block = (name, obj, keys, last) => {
    const ks = sortKeys(obj); L.push(` "${name}": {`);
    ks.forEach((k, i) => L.push(`  ${JSON.stringify(k)}: ${JSON.stringify(pick(obj[k], keys))}${i < ks.length - 1 ? ',' : ''}`));
    L.push(' }' + (last ? '' : ','));
  };
  block('modules', m.modules, MOD_KEYS_OUT);
  block('inline', m.inline, INLINE_KEYS_OUT);
  const fs_ = sortKeys(m.order); L.push(' "order": {');
  fs_.forEach((f, i) => { L.push(`  ${JSON.stringify(f)}: [`); m.order[f].forEach((s, j) => L.push(`   ${JSON.stringify(pick(s, SITE_KEYS))}${j < m.order[f].length - 1 ? ',' : ''}`)); L.push('  ]' + (i < fs_.length - 1 ? ',' : '')); });
  L.push(' },');
  L.push(' "precacheOrder": [');
  m.precacheOrder.forEach((e, i) => L.push(`  ${JSON.stringify(e)}${i < m.precacheOrder.length - 1 ? ',' : ''}`));
  L.push(' ]');
  L.push('}');
  return L.join('\n') + '\n';
}

/** Which module a site names: the file beside the referrer, else (a loader) the app folder — chosen by what the manifest lists, not by the disk. */
function targetOf(m, file, as) {
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(as)) return as;
  const a = P.normalize(P.join(P.dirname(file), as));
  if (m.modules[a] || file.endsWith('.html')) return a;
  const b = P.normalize(P.join(m.app, as));
  return m.modules[b] ? b : a;
}

/** B1 manifest -> B0 shape ({modules:[{file,deps,load,lazyGroup,precache,sites:[{in,at,kind,as,…}]}], pages, loaders, …}). No `v` (B4-HASH): the code of a site is computed by write(). */
function expand(m) {
  const mods = new Map(Object.keys(m.modules).map(f => [f, Object.assign({ file: f, sites: [] }, m.modules[f])])), fails = [];
  for (const f of sortKeys(m.order)) m.order[f].forEach((s, at) => {
    const t = targetOf(m, f, s.as), mod = mods.get(t);
    if (!mod) { fails.push(`${f}: site ${at} (${s.as}) names ${t}, which has no line in modules`); return; }
    mod.sites.push(Object.assign({ in: f, at, kind: s.kind, as: s.as }, s.onerror != null ? { onerror: s.onerror } : {}, s.q ? { q: s.q } : {}, s.pin ? { pin: true } : {}, s.keep ? { keep: s.keep } : {}));
  });
  for (const mod of mods.values()) if (!mod.sites.length) fails.push(`modules: ${mod.file} has no site in order`);
  const files = sortKeys(m.order);
  return { b0: { app: m.app, sw: m.sw, cacheVersion: m.cacheVersion, depsDeclared: m.depsDeclared, pages: files.filter(f => f.endsWith('.html')), loaders: files.filter(f => !f.endsWith('.html')),
    modules: [...mods.values()], precacheOrder: m.precacheOrder.slice() }, fails };
}

const EXTERNAL = /^[a-z][a-z0-9+.-]*:|^\/\//i;
/** B4-HASH: the code of a file's bytes = the first 8 hex of their SHA-256 (decision B4-HASH-Q1: the bytes as committed in git, the press writes it before the commit). */
const hash8 = buf => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);

// ---- alignment: a tag / precache entry added to or removed from the manifest becomes a line added to / removed from the file
function lcs(a, b) {   // index pairs of the longest common subsequence of two key arrays
  const n = a.length, k = b.length, d = Array.from({ length: n + 1 }, () => new Int32Array(k + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = k - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const pairs = []; let i = 0, j = 0;
  while (i < n && j < k) { if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
  return pairs;
}
const lineStart = (src, i) => src.lastIndexOf('\n', i - 1) + 1, lineEnd = (src, i) => { const e = src.indexOf('\n', i); return e < 0 ? src.length : e; };
const indentAt = (src, i) => /^[ \t]*/.exec(src.slice(lineStart(src, i)))[0];
/**
 * Make the file hold exactly the wanted sites (by kind|as), inserting/removing only `insertable` kinds; returns the new text or a reason.
 * @param {string} src @param {{start,end,key,kind}[]} have - the file's sites @param {{key,kind,text}[]} want
 */
function align(src, have, want, insertable, lines, file, entry) {
  const pairs = lcs(have.map(h => h.key), want.map(w => w.key)), keptH = new Set(pairs.map(p => p[0])), keptW = new Set(pairs.map(p => p[1]));
  const bad = have.filter((h, i) => !keptH.has(i) && !insertable.has(h.kind)).concat(want.filter((w, j) => !keptW.has(j) && !insertable.has(w.kind)));
  if (bad.length) return { why: `${file}: the ${bad[0].kind} site ${bad[0].key.split('|')[1]} is in ${keptH.size < have.length && have.includes(bad[0]) ? 'the file but not in' : 'modules.json but not in'} the other; a ${bad[0].kind} site is placed in the code by hand and listed in modules.json order` };
  const ops = [];   // {at, del, ins}
  have.forEach((h, i) => {
    if (keptH.has(i)) return;
    const ls = lineStart(src, h.start), le = lineEnd(src, h.end), rest = (src.slice(ls, h.start) + src.slice(h.end, le)).replace(entry ? /^[\s,]*|[\s,]*$/g : /^\s*|\s*$/g, '');
    if (!rest || (entry && /^\/\//.test(rest))) { if (rest) lines.push(`§MANIFEST_DROPPED_COMMENT file=${file} line=${src.slice(0, ls).split('\n').length} comment=${JSON.stringify(rest)}`); ops.push({ at: ls, del: le + 1 - ls, ins: '' }); }
    else { let e = h.end; if (entry) { const m = /^\s*,\s*/.exec(src.slice(e)); if (m) e += m[0].length; } ops.push({ at: h.start, del: e - h.start, ins: '' }); }
  });
  // a wanted site missing from the file goes on its own line after the nearest earlier kept site of an insertable kind (else before the
  // nearest later one); several new sites at one place are written in manifest order
  const mapW2H = new Map(pairs.map(p => [p[1], p[0]])), after = new Map(), before = new Map();
  for (let j = 0; j < want.length; j++) {
    if (mapW2H.has(j)) continue;
    const w = want[j], line = w.text + (entry ? ',' : '');
    let q = j - 1; while (q >= 0 && !(mapW2H.has(q) && insertable.has(have[mapW2H.get(q)].kind))) q--;
    if (q >= 0) { const h = have[mapW2H.get(q)]; if (!after.has(h)) after.set(h, []); after.get(h).push(line); continue; }
    q = j + 1; while (q < want.length && !(mapW2H.has(q) && insertable.has(have[mapW2H.get(q)].kind))) q++;
    if (q < want.length) { const h = have[mapW2H.get(q)]; if (!before.has(h)) before.set(h, []); before.get(h).push(line); continue; }
    ops.push({ why: `${file}: no ${[...insertable].join('/')} site to place ${w.key.split('|')[1]} next to` });
  }
  for (const [h, ls] of after) {
    const le = lineEnd(src, h.end), ind = indentAt(src, h.start);
    // B2 (#3370): more sites follow on the anchor's line (ERP pages keep several tags on one line): the new site stays on that line, right after
    //   its anchor, so the file's order is the manifest's and removing it again gives back the same bytes
    if (have.some(x => x !== h && x.start >= h.end && x.start < le)) {
      // a precache entry goes in AFTER the separator that follows its anchor and repeats that separator (B3, #3377: 'a','b' and 'a', 'b' both come back byte-identical on removal)
      const sep = entry ? (/^\s*,[ \t]*/.exec(src.slice(h.end)) || [','])[0] : '';
      ops.push({ at: h.end + sep.length, del: 0, ins: ls.map(l => entry ? l.replace(/,$/, '') + sep : l).join('') }); continue;
    }
    if (entry && !/^\s*,/.test(src.slice(h.end, le))) ops.push({ at: h.end, del: 0, ins: ',' });
    ops.push({ at: le, del: 0, ins: ls.map(l => '\n' + ind + l).join('') });
  }
  for (const [h, ls] of before) { const st = lineStart(src, h.start), ind = indentAt(src, h.start);
    if (have.some(x => x !== h && x.end <= h.start && x.end > st)) { ops.push({ at: h.start, del: 0, ins: ls.map(l => entry ? l.replace(/,$/, '') + ', ' : l).join('') }); continue; }
    ops.push({ at: st, del: 0, ins: ls.map(l => ind + l + '\n').join('') }); }
  const why = ops.find(o => o.why); if (why) return { why: why.why };
  ops.sort((a, b) => b.at - a.at || b.del - a.del);
  let out = src; for (const o of ops) out = out.slice(0, o.at) + o.ins + out.slice(o.at + o.del);
  return { text: out, changed: ops.length };
}

/**
 * Write one source app: the manifest + each owned file's hand-kept text -> the new texts (nothing is written to disk here).
 * B4-HASH (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B4-HASH BUILD SPEC" §1-§4): every site whose target is a file in the repo gets that file's code,
 *   the first 8 hex of the SHA-256 of its bytes. A loader's bytes hold its children's codes, so codes are computed children first (a cycle is refused, naming it).
 *   Not coded, kept exactly as the file has it: a pinned site (the service-worker register line), another site's address, a file that is not on disk, and a file's reference to itself.
 *   [Before J6-L3: with `raise`, the app's CACHE_VERSION went up by one when the code of a site in a file of the app's own folder changed (B3-OUT rule 5: no service worker
 *   serves a file outside it). J6-L3: no raise; swGenerate() derives the version.]
 *   B3-OUT rule 5, EXTENDED for common/lib/ (J6-L2b, bim-ootb #4250): a worker may precache and serve the ONE shared copy of a library under common/lib/ (the ERP's
 *   '../common/lib/sql-wasm.{js,wasm}', the viewer's and modeller's web-ifc / planegcs / sql-wasm), so a user of two apps downloads it once, not once per app folder.
 *   It is safe because the version of every worker is derived from the files it names, common/lib/ ones included (swOutsideNames): a changed shared library moves the
 *   version of each app whose worker lists it, which is what the rule protected. Any other file outside the app folder stays the app's own business (rule 5 as before).
 * @param {string} root @param {string} app
 * @param {{manifest?:object, texts?:Map<string,string>, raise?:boolean}} [o] - an in-memory manifest / file texts to use instead of the disk
 * @returns {{out:Map<string,string>, lines:string[], fails:string[], changes:object[], coded:Map<string,number>, kept:object, cacheVersion:{from:string,to:string}|null}}
 *   changes: every coded site whose code differs from the file's {in,at,kind,as,target,from,to,inApp}; coded: target -> how many sites carry its code.
 */
function write(root, app, o) {
  o = o || {};
  const m = o.manifest || JSON.parse(fs.readFileSync(path.join(root, sourceFile(app)), 'utf8'));
  const read = f => o.texts && o.texts.has(f) ? o.texts.get(f) : fs.readFileSync(path.join(root, f), 'utf8');
  const readBuf = f => { if (o.texts && o.texts.has(f)) return Buffer.from(o.texts.get(f), 'utf8'); try { return fs.readFileSync(path.join(root, f)); } catch (e) { return null; } };   // raw bytes: a .wasm or a BOM must hash as they are
  const out = new Map(), lines = [], fails = [], changes = [], coded = new Map(), kept = { pin: 0, external: 0, self: 0, missing: 0 }, res = { out, lines, fails, changes, coded, kept, cacheVersion: null };
  const { b0, fails: ef } = expand(m); fails.push(...ef);
  if (fails.length) return res;
  const G = GM();
  // pass 1: the structure (tags added to / removed from the manifest become lines), against the file's current sites
  const plan = new Map();
  for (const f of sortKeys(m.order)) {
    let src = read(f), sites = G.readSites(f, src);
    if (!sites) { fails.push('cannot parse ' + f); continue; }
    const want = m.order[f].map(s => ({ key: s.kind + '|' + s.as, kind: s.kind, text: G.renderSite({ kind: s.kind, as: s.as, v: null, onerror: s.onerror, q: s.q, keep: s.keep }) }));
    const keys = sites.map(s => s.kind + '|' + s.as);
    if (keys.join('\n') !== want.map(w => w.key).join('\n')) {
      const a = align(src, sites.map((s, i) => Object.assign({ key: keys[i] }, s)), want, new Set(f.endsWith('.html') ? ['tag', 'hint'] : []), lines, f, false);
      if (a.why) { fails.push(a.why); continue; }
      src = a.text; sites = G.readSites(f, src);
      lines.push(`§MANIFEST_WRITE_PLACED file=${f} lines_changed=${a.changed}`);
    }
    plan.set(f, { src, sites });
  }
  if (fails.length) return res;
  // pass 2: the codes, children first. render(f) = the file with every site written; codeOf(t) = hash of t's bytes (a listed loader: of what render gives).
  const dir = P.dirname(m.sw), rendered = new Map(), memo = new Map(), state = new Map();
  const codeOf = (t, stack) => {
    if (memo.has(t)) return memo.get(t);
    let buf;
    if (plan.has(t)) { const text = render(t, stack); buf = text == null ? null : Buffer.from(text, 'utf8'); } else buf = readBuf(t);
    const c = buf ? hash8(buf) : null; memo.set(t, c); return c;
  };
  const render = (f, stack) => {
    if (rendered.has(f)) return rendered.get(f);
    if (state.get(f) === 1) { fails.push('cycle: ' + stack.concat(f).join(' -> ') + ' (a loader\'s code holds its children\'s codes, so a loader cannot list a file that lists it)'); return null; }
    state.set(f, 1);
    const { src, sites } = plan.get(f); let text = '', pos = 0;
    sites.forEach((cur, i) => {
      const spec = m.order[f][i], t = targetOf(m, f, spec.as);
      let v = cur.v, why = null;
      if (spec.pin) why = 'pin'; else if (EXTERNAL.test(spec.as)) why = 'external'; else if (t === f) why = 'self';
      else { const c = codeOf(t, stack.concat(f)); if (c == null) why = 'missing'; else { v = c; } }
      if (why) kept[why]++;
      else {
        coded.set(t, (coded.get(t) || 0) + 1);
        if (v !== cur.v) changes.push({ in: f, at: i, kind: spec.kind, as: spec.as, target: t, from: cur.v, to: v, inApp: f.startsWith(dir + '/'), line: src.slice(0, cur.start).split('\n').length });
      }
      text += src.slice(pos, cur.start) + G.renderSite({ kind: spec.kind, as: spec.as, v, onerror: spec.onerror, q: spec.q, keep: spec.keep }); pos = cur.end;
    });
    state.set(f, 2);
    const t = text + src.slice(pos); rendered.set(f, t); return t;
  };
  for (const f of plan.keys()) render(f, []);
  if (fails.length) return res;
  for (const [f, t] of rendered) out.set(f, t);
  // J6-L3 (bim-compiler prompts/JASAD_ROADMAP.md §J6-L3; bim-ootb #4243): CACHE_VERSION is never stepped here any more. m.sw is the committed SOURCE of the worker (<app>/sw.src.js),
  //   whose CACHE_VERSION literal is the slot SW_SLOT; the served <app>/sw.js is written by swGenerate() below with a version derived from the files. `raise` is accepted and ignored.
  // the service worker
  let src = read(m.sw), sf = G.swFrame(m.sw, src);
  if (!sf.sw.parsed || !sf.sw.cacheVersion) { fails.push(m.sw + ': cannot read PRECACHE_ASSETS / CACHE_VERSION'); return res; }
  if (sf.pre.map(e => e.as).join('\n') !== m.precacheOrder.join('\n')) {
    const a = align(src, sf.pre.map(e => ({ start: e.start, end: e.end, key: 'pre|' + e.as, kind: 'pre' })), m.precacheOrder.map(e => ({ key: 'pre|' + e, kind: 'pre', text: "'" + e + "'" })), new Set(['pre']), lines, m.sw, true);
    if (a.why) { fails.push(a.why); return res; }
    src = a.text; sf = G.swFrame(m.sw, src);
    lines.push(`§MANIFEST_WRITE_PLACED file=${m.sw} lines_changed=${a.changed}`);
  }
  let text = '', pos = 0;
  for (const sl of sf.slots) { text += src.slice(pos, sl.start) + (sl.sw === 'cv' ? "'" + m.cacheVersion + "'" : "'" + m.precacheOrder[sl.i] + "'"); pos = sl.end; }
  out.set(m.sw, text + src.slice(pos));
  out.set(sourceFile(app), serialize(m));
  return res;
}

// ---- J6-L3 (bim-compiler prompts/JASAD_ROADMAP.md §J6-L3; bim-ootb #4243): <app>/sw.js is WRITTEN, never committed -------------------------------------------------
// Before: half of all commits touched a sw.js, because every change to a cached file stepped CACHE_VERSION by hand, and parallel branches collided on that line.
// Now the committed file is <app>/sw.src.js (modules.json `sw`), whose CACHE_VERSION literal is SW_SLOT; swGenerate() writes <app>/sw.js from it, the deploy job,
// CI and scripts/dev.js run it (node scripts/gen_manifest.js --sw), and sw.js is gitignored. CACHE_VERSION = 'v' + the first 8 hex of the SHA-256 of a list of
// "<file> <code>" lines, one per file the worker can serve from its cache, so it changes exactly when one of them does and nobody raises it by hand:
//   - every file of the app's folder (git ls-files), except tests/ and test/ folders, *.md, *.db (a .db never passes the worker) and sw.js itself;
//   - every file OUTSIDE the folder that a string literal of the worker names ('../modeller/lib/pdfjs/pdf.min.js' in erp's LOCAL_LIBS), read with the parser;
//   - the worker's own source.
// This is wider than "the precache list with its codes" (the spec's words) on purpose: a worker also caches files at run time (cache-first for lib/, .json, .wasm),
// which a hand raise covered before; with no hand raise left, every such file must move the version itself.
const SW_SLOT = 'v0';                            // the CACHE_VERSION literal of a sw.src.js: a slot, never a version a user sees
const swServed = app => app + '/sw.js';          // the file the browser registers and fetches
const SW_KEY_SKIP = /(^|\/)tests?\/|\.md$|\.db$/;
/** The tree as files: the working tree (git ls-files + the bytes on disk). */
function fsIo(root) {
  return { list: prefix => require('./tracked_files.js').trackedFiles(root, prefix),
    read: f => { try { return fs.readFileSync(path.join(root, f)); } catch (e) { return null; } } };
}
/** The tree as files at a commit, read from git without a checkout (one `git cat-file --batch` for all files). */
function gitIo(root, ref) {
  const cp = require('child_process'), sha = cp.execFileSync('git', ['-C', root, 'rev-parse', '--verify', ref + '^{commit}'], { encoding: 'utf8' }).trim(), cache = new Map();
  const io = { sha,
    list: prefix => cp.execFileSync('git', ['-C', root, 'ls-tree', '-r', '--name-only', sha, '--', prefix || '.'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean),
    prefetch: files => {
      const want = [...new Set(files)].filter(f => !cache.has(f)); if (!want.length) return;
      const out = cp.spawnSync('git', ['-C', root, 'cat-file', '--batch'], { input: want.map(f => sha + ':' + f).join('\n') + '\n', maxBuffer: 1 << 30 }).stdout;
      let pos = 0;
      for (const f of want) {
        const nl = out.indexOf(10, pos), head = out.slice(pos, nl).toString('utf8'); pos = nl + 1;
        if (/ missing$/.test(head)) { cache.set(f, null); continue; }
        const size = +head.split(' ')[2]; cache.set(f, out.slice(pos, pos + size)); pos += size + 1;
      }
    },
    read: f => { if (!cache.has(f)) io.prefetch([f]); return cache.get(f); } };
  return io;
}
/** A module file's bytes for the readers (owner, deps candidates): the served sw.js is read from its committed source, so a check gives the same answer with or without a generated sw.js. */
function moduleFile(root, f) {
  const m = /^([^/]+)\/sw\.js$/.exec(f);
  return m && fs.existsSync(path.join(root, m[1], 'sw.src.js')) ? m[1] + '/sw.src.js' : f;
}
/** The string literals of a worker that name a file outside its folder, resolved (parser; comments are not read). */
function swOutsideNames(app, src) {
  const R = require('./page_refs.js'), ast = R.parseJs(src), out = new Set();
  const walk = n => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === 'Literal' && typeof n.value === 'string' && n.value.startsWith('../')) {
      const t = P.normalize(P.join(app, n.value.split(/[?#]/)[0]));
      if (!t.startsWith(app + '/') && !t.startsWith('..')) out.add(t);
    }
    for (const k of Object.keys(n)) if (k !== 'range' && k !== 'loc' && n[k] && typeof n[k] === 'object') walk(n[k]);
  };
  if (ast) walk(ast);
  return [...out].sort();
}
/**
 * Write one app's service worker: <app>/sw.src.js with its precache slots filled from modules.json precacheOrder and CACHE_VERSION derived (see above).
 * Nothing is written to disk here.
 * @param {string} root @param {string} app
 * @param {{read:(f:string)=>Buffer|null, list:(prefix:string)=>string[], prefetch?:(files:string[])=>void}} [io] - fsIo(root) (default) or gitIo(root, ref)
 * @returns {{file:string, src:string, text:string, version:string, keys:string[], outside:string[], fails:string[]}}
 *   keys = the "<file> <code>" lines the version is the hash of (sorted); outside = the files outside the folder among them.
 */
// §OFFLINE_SET (bim-compiler prompts/OFFLINE_HUB_SW_SCOPE_GAP.md §GUARANTEE G1): what a person who chose offline must hold, taken from the tree (no hand list):
//   every file the app can serve under its folder and common/, plus the modules.json targets outside them. Not: tests, docs, databases, a building's patches (data), workers, dictionaries.
const OFFLINE_SLOT = 'const OFFLINE_SET = [];';
const OFFLINE_EXT = /\.(m?js|css|json|wasm|html|png|jpe?g|svg|hdr|gz|tsv|csv|xml|xlsx|txt|ttf|webmanifest|bin|sql)$/i;
const OFFLINE_SKIP = /(^|\/)tests?\/|witness|(^|\/)buildings\/patches\/|(^|\/)sw(\.src)?\.js$|(^|\/)(modules|questions)\.json$/;
function offlineFiles(app, m, io) {
  const all = new Set(io.list(app + '/').concat(io.list('common/'), Object.keys(m.modules)));
  return [...all].filter(f => !/^(https?:)?\/\//.test(f) && OFFLINE_EXT.test(f) && !OFFLINE_SKIP.test(f)).sort();
}
function swGenerate(root, app, io) {
  io = io || fsIo(root);
  const res = { file: swServed(app), src: null, text: null, version: null, keys: [], outside: [], fails: [] };
  const mb = io.read(sourceFile(app)); if (!mb) { res.fails.push(sourceFile(app) + ': not found'); return res; }
  let m; try { m = JSON.parse(mb.toString('utf8')); } catch (e) { res.fails.push(sourceFile(app) + ': not JSON'); return res; }
  res.src = m.sw;
  if (m.sw === swServed(app)) { res.fails.push(`${sourceFile(app)}: "sw" names ${m.sw}, the served file; it must name the committed source ${app}/sw.src.js (J6-L3)`); return res; }
  const sb = io.read(m.sw); if (!sb) { res.fails.push(m.sw + ': not found'); return res; }
  const src = sb.toString('utf8'), sf = GM().swFrame(m.sw, src);
  if (!sf.sw.parsed || !sf.sw.cacheVersion) { res.fails.push(m.sw + ': cannot read PRECACHE_ASSETS / CACHE_VERSION'); return res; }
  if (sf.sw.cacheVersion.value !== SW_SLOT) { res.fails.push(`${m.sw}: CACHE_VERSION must be the slot '${SW_SLOT}' (the version is derived when sw.js is written; never typed)`); return res; }
  if (sf.pre.length !== m.precacheOrder.length) { res.fails.push(`${m.sw}: ${sf.pre.length} PRECACHE_ASSETS entries for ${m.precacheOrder.length} in precacheOrder; run: node scripts/gen_manifest.js --write ${app}`); return res; }
  const own = io.list(app + '/').filter(f => !SW_KEY_SKIP.test(f) && f !== swServed(app) && f !== m.sw);
  const outside = swOutsideNames(app, src);
  if (io.prefetch) io.prefetch(own.concat(outside));
  const line = f => { const b = io.read(f); return b ? f + ' ' + hash8(b) : null; };
  const offline = src.includes(OFFLINE_SLOT) ? offlineFiles(app, m, io).map(f => { const b = io.read(f); return b ? [P.relative(app, f), hash8(b)] : null; }).filter(Boolean) : null;
  res.offline = offline;
  const extra = offline ? offline.map(e => 'offline ' + e[0] + ' ' + e[1]) : [];
  const keys = own.map(line).filter(Boolean).concat(outside.map(line).filter(Boolean), [m.sw + ' ' + hash8(sb)], extra).sort();
  res.outside = outside.filter(f => io.read(f) != null);
  res.keys = keys;
  res.version = 'v' + crypto.createHash('sha256').update(keys.join('\n')).digest('hex').slice(0, 8);
  let text = '', pos = 0;
  for (const sl of sf.slots) { text += src.slice(pos, sl.start) + (sl.sw === 'cv' ? "'" + res.version + "'" : "'" + m.precacheOrder[sl.i] + "'"); pos = sl.end; }
  res.text = text + src.slice(pos);
  if (offline) res.text = res.text.replace(OFFLINE_SLOT, () => 'const OFFLINE_SET = ' + JSON.stringify(offline) + ';');
  return res;
}

// ---- extractors (C15): never written by guess
const OWNER_RE = /prompts\/[A-Za-z0-9_][A-Za-z0-9_.\/-]*?\.md/g;
/** The prompts/*.md files a module's own header comment names: one -> that file, 2+ -> the list, none -> "". */
function ownerOf(src) {
  let s = src.replace(/^#![^\n]*\n/, ''), head = '';
  for (;;) { const m = /^\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/.exec(s); if (!m) break; head += m[1] + '\n'; s = s.slice(m[0].length); }
  const names = [...new Set(head.match(OWNER_RE) || [])];
  return names.length === 0 ? '' : names.length === 1 ? names[0] : names;
}
/** Tracked test files whose text names a module's file inside a string literal, resolved from the test's folder, the repo root, or — only for a test
 *  inside the app's own folder or one that spells the app folder ('modeller', "modeller/…") — the app folder (a bare 'sw.js' in a devtools test is not the modeller's sw.js: measured, bim-ootb #3266 CI). */
function witnessesOf(root, app, files) {
  const set = new Set(files), out = new Map(files.map(f => [f, new Set()]));
  const ls = require('./tracked_files.js').trackedFiles(root).filter(f => /(^|\/)tests?\/.*\.(m?js|cjs|py|sh)$/.test(f));
  const STR = /(['"`])((?:(?!\1)[^\\\n]|\\.){1,300}?)\1/g;
  for (const t of ls) {
    let src; try { src = fs.readFileSync(path.join(root, t), 'utf8'); } catch (e) { continue; }
    const inApp = t.startsWith(app + '/') || new RegExp("['\"`]" + app + "(['\"`]|/)").test(src);   // the test lives in the app, or spells the app folder itself
    for (const mm of src.matchAll(STR)) {
      const v = mm[2].split('?')[0].replace(/^\.\//, '');
      if (!/\.(m?js|json|wasm|css|html)$/.test(v) || /\$\{/.test(v)) continue;
      for (const c of [P.normalize(P.join(P.dirname(t), v)), ...(inApp ? [P.normalize(P.join(app, v))] : []), P.normalize(v.replace(/^\//, ''))]) if (set.has(c)) out.get(c).add(t);
    }
  }
  return new Map([...out].map(([f, s]) => [f, [...s].sort()]));
}

/** The edges a person reviews (order-forcing) and their sha; call-time edges are recorded as `uses` on the tool's evidence alone (B1-Q3). */
function review(root, app, m) {
  const D = require('../gen_deps_candidates.js'), r = D.candidates(root, app, { manifest: m });
  const forcing = r.edges.filter(e => FORCING.has(e.cls));
  const sha = crypto.createHash('sha256').update(forcing.map(e => [e.from, e.to, e.cls, e.names.join(',')].join('|')).join('\n')).digest('hex');
  return { r, forcing, sha, unreviewed: forcing.filter(e => e.state === 'new'), unrecordedUses: r.edges.filter(e => !FORCING.has(e.cls) && e.state === 'new') };
}
const recOf = (m, from) => m.modules[from] || m.inline[from] || null;

/** --write's refresh of the extracted fields: owner, and the call-time / import edges into `uses`. */
function refresh(root, app, m, lines) {
  const files = Object.keys(m.modules).filter(f => /\.m?js$/.test(f) && fs.existsSync(path.join(root, moduleFile(root, f))));   // J6-L3: sw.js is read from its source
  for (const f of Object.keys(m.modules)) m.modules[f].owner = files.includes(f) ? ownerOf(fs.readFileSync(path.join(root, moduleFile(root, f)), 'utf8')) : '';
  const rv = review(root, app, m); let added = 0;
  for (const e of rv.unrecordedUses) { const rec = recOf(m, e.from) || (m.inline[e.from] = { deps: [], uses: [], notDeps: [] }); rec.uses = [...new Set([...rec.uses, e.to])].sort(); added++; }
  lines.push(`§MANIFEST_REFRESH app=${app} owner_gap=${Object.values(m.modules).filter(x => x.owner === '').length} uses_added=${added} unreviewed_forcing=${rv.unreviewed.length}`);
}

/**
 * B4-HASH: the forgotten presses in ONE owned file: each site whose `?v=` is not the code of the file it names now. cur = the file on disk, t = what write() gives.
 * @returns {null|{sites:{target:string,in:string,line:number,text:string}[], fixed:string}} null = the two do not hold the same sites (a hand edit: the caller judges it); text = the check's own line; fixed = cur with only the codes put right
 */
function staleSites(m, f, cur, t) {
  const G = GM(), have = G.readSites(f, cur), want = G.readSites(f, t), sites = [];
  if (!have || !want || have.length !== want.length || !have.every((s, i) => s.kind === want[i].kind && s.as === want[i].as)) return null;
  let fixed = '', pos = 0;
  have.forEach((s, i) => {
    const bad = s.v !== want[i].v, line = bad ? cur.slice(0, s.start).split('\n').length : 0, target = bad ? targetOf(m, f, s.as) : '';
    if (bad) sites.push({ target, in: f, line, text: `${target} changed but ${f}:${line} still says ${s.v == null ? 'no ?v=' : '?v=' + s.v}; run: node scripts/bump.js ${target} --write` });
    fixed += cur.slice(pos, s.start) + (bad ? t.slice(want[i].start, want[i].end) : cur.slice(s.start, s.end)); pos = s.end;
  });
  return { sites, fixed: fixed + cur.slice(pos) };
}
/**
 * The stale codes of the tree, as --check words them (JASAD R9d: the add-on's warning and its Check step ask this; no second rule there).
 * @param {string} root @param {string} [file] only the sites that name this file (an app whose list does not hold it is not read)
 * @returns {{app:string, sites:object[], fails:string[]}[]} one entry per app read; fails = why an app could not be judged
 */
function staleCodes(root, file) {
  const out = [];
  for (const app of GM().APPS.filter(a => hasSource(root, a))) {
    const m = JSON.parse(fs.readFileSync(path.join(root, sourceFile(app)), 'utf8')); if (file && !(m.modules || {})[file]) continue;
    const w = write(root, app, { manifest: m }), sites = [];
    for (const [f, t] of w.out) { if (f === m.sw || f === sourceFile(app)) continue; const cur = fs.readFileSync(path.join(root, f), 'utf8'), st = t === cur ? null : staleSites(m, f, cur, t); if (st) sites.push(...st.sites.filter(x => !file || x.target === file)); }
    out.push({ app, sites, fails: w.fails });
  }
  return out;
}

/**
 * The source checks of one app (W-MANIFEST-ROUNDTRIP C8, C11-part, C13, C14, C15 and the refusals R6-R12 exercise).
 * @param {{texts?:Map<string,string>, manifestText?:string, skipReview?:boolean}} [o]
 */
function check(root, app, o) {
  o = o || {};
  const G = GM(), R = require('./page_refs.js'), lines = [], fails = [], info = {};
  const raw = o.manifestText != null ? o.manifestText : fs.readFileSync(path.join(root, sourceFile(app)), 'utf8');
  let m; try { m = JSON.parse(raw); } catch (e) { fails.push(sourceFile(app) + ': not JSON (' + e.message + ')'); return { lines, fails, info }; }
  const Ajv = require(path.join(__dirname, '..', '..', 'node_modules', 'ajv')), v = new Ajv({ allErrors: true, allowUnionTypes: true }).compile(SCHEMA);
  if (!v(m)) { fails.push(sourceFile(app) + ': schema: ' + new Ajv().errorsText(v.errors)); return { lines, fails, info }; }
  if (serialize(m) !== raw) { const a = serialize(m).split('\n'), b = raw.split('\n'), i = a.findIndex((x, k) => x !== b[k]); fails.push(`${sourceFile(app)}:${i + 1} is not canonical (keys in a fixed order, one record per line); run: node scripts/gen_manifest.js --write ${app}`); }
  const w = write(root, app, { manifest: JSON.parse(raw), texts: o.texts });
  fails.push(...w.fails);
  const read = f => o.texts && o.texts.has(f) ? o.texts.get(f) : fs.readFileSync(path.join(root, f), 'utf8');
  let identical = 0;
  let stale = 0;
  for (const [f, t] of w.out) {
    const cur = f === sourceFile(app) ? raw : read(f);
    if (t === cur) { identical++; continue; }
    if (f === sourceFile(app)) continue;   // reported above as not canonical
    // B4-HASH §6: a site whose code is not what its file's bytes now give is a forgotten press: name the file, the page:line and the command (CI's net)
    const st = f === m.sw ? null : staleSites(m, f, cur, t);
    if (st) { stale += st.sites.length; st.sites.forEach(x => fails.push(x.text)); if (st.sites.length && st.fixed === t) continue; }
    let i = 0; while (i < t.length && t[i] === cur[i]) i++;
    fails.push(`${f}:${cur.slice(0, i).split('\n').length} differs from what modules.json writes (a hand edit of a generated site?); edit ${sourceFile(app)}, then run: node scripts/gen_manifest.js --write ${app}`);
  }
  info.stale = stale; info.coded = w.coded; info.kept = w.kept;
  if (w.lines.some(l => l.startsWith('§MANIFEST_WRITE_PLACED'))) fails.push(`${app}: a site is in modules.json but not in the file (or the reverse); run: node scripts/gen_manifest.js --write ${app}`);
  info.files = w.out.size; info.identical = identical;
  // markers: every script tag of a page with a marker pair sits between them; every precache entry sits between the sw.js pair
  for (const f of sortKeys(m.order).filter(f => f.endsWith('.html'))) {
    const src = read(f), B = [...src.matchAll(BEGIN_TAGS_G)], E = [...src.matchAll(END_TAGS_G)], tags = R.readHtml(src).tags, ln = i => src.slice(0, i).split('\n').length;
    if (!B.length && !E.length && tags.length <= 1) continue;
    if (!B.length || !E.length) { fails.push(`${f}: needs one <!-- §MANIFEST:BEGIN ${app} tags … --> … <!-- §MANIFEST:END ${app} tags --> pair`); continue; }
    // any number of pairs (B2: a page whose tags sit in groups far apart), in order, never nested
    if (B.length !== E.length || B.some((b, i) => b.index > E[i].index || (i && E[i - 1].index > b.index))) { fails.push(`${f}: its §MANIFEST:BEGIN / §MANIFEST:END ${app} tags markers are not pairs in order (${B.length} BEGIN, ${E.length} END)`); continue; }
    const inPair = t => B.findIndex((b, i) => t.start > b.index && t.end < E[i].index);
    tags.filter(t => inPair(t) < 0).forEach(t => fails.push(`${f}:${ln(t.start)} a <script src> outside the §MANIFEST markers (${t.as}); script tags are written from ${sourceFile(app)}`));
    B.forEach((b, i) => { if (!tags.some(t => inPair(t) === i)) fails.push(`${f}:${ln(b.index)} a §MANIFEST marker pair with no script tag in it`); });
    info.pairs = (info.pairs || 0) + B.length;
  }
  // WO-33 (bim-compiler prompts/MOBILE_PERF.md "WO-33"): every `desk` file of a page has exactly ONE early-fetch hint in that page and every hint belongs to a desk file (the hint is what makes the gated
  //   files start as early as static tags did; one without its desk site would make a phone fetch a file it never runs, a desk site without one is the +5 % the gate cost). The code needs no check of its own:
  //   both sites are coded by write() from the same file, so a stale or different one is refused above as any stale site is. Hints sit between a `§MANIFEST:BEGIN <app> hints` pair, in the page head.
  info.hints = 0;
  for (const f of sortKeys(m.order).filter(f => f.endsWith('.html'))) {
    const src = read(f), hs = R.readHtml(src).hints, ln = i => src.slice(0, i).split('\n').length;
    const desk = m.order[f].filter(z => z.kind === 'desk').map(z => targetOf(m, f, z.as)), hint = m.order[f].filter(z => z.kind === 'hint').map(z => targetOf(m, f, z.as));
    const count = a => a.reduce((mp, x) => mp.set(x, (mp.get(x) || 0) + 1), new Map());
    const dc = count(desk), hc = count(hint);
    for (const [t, n] of dc) if (hc.get(t) !== 1) fails.push(`${f}: desk file ${t} has ${hc.get(t) || 0} hint(s) (needs exactly 1: add a {"kind":"hint","as":…} line before the first tag in ${sourceFile(app)} order, then run: node scripts/gen_manifest.js --write ${app}); desk sites: ${n}`);
    for (const [t, n] of hc) if (!dc.has(t)) fails.push(`${f}: hint for ${t} has no desk site in the page (a phone would fetch a file the gate never writes); remove it from ${sourceFile(app)} order`);
    const B = [...src.matchAll(BEGIN_HINTS)], E = [...src.matchAll(END_HINTS)];
    if (!hs.length && !B.length && !E.length) continue;
    if (B.length !== 1 || E.length !== 1 || B[0].index > E[0].index) { fails.push(`${f}: needs exactly one <!-- §MANIFEST:BEGIN ${app} hints … --> … <!-- §MANIFEST:END ${app} hints --> pair for its early-fetch hints (${B.length} BEGIN, ${E.length} END)`); continue; }
    hs.filter(h => !(h.start > B[0].index && h.end < E[0].index)).forEach(h => fails.push(`${f}:${ln(h.start)} an early-fetch hint outside the §MANIFEST hints markers (${h.as}); hints are written from ${sourceFile(app)}`));
    const firstScript = /<script\b/i.exec(src); if (firstScript && E[0].index > firstScript.index) fails.push(`${f}:${ln(E[0].index)} the hints block ends after the page's first <script> (the browser's preload scanner must see the hints before any script)`);
    hs.filter(h => !h.canonical).forEach(h => fails.push(`${f}:${ln(h.start)} a hint that is not the generator's spelling (${h.raw.slice(0, 100)})`));
    info.hints += hs.length;
  }
  { const src = read(m.sw), b = BEGIN_PRE.exec(src), e = END_PRE.exec(src), sf = G.swFrame(m.sw, src);
    if (!b || !e) fails.push(`${m.sw}: needs the // §MANIFEST:BEGIN precache … // §MANIFEST:END precache pair`);
    else sf.pre.filter(x => x.start < b.index || x.end > e.index).forEach(x => fails.push(`${m.sw}:${src.slice(0, x.start).split('\n').length} a precache entry outside the §MANIFEST markers (${x.as})`)); }
  // precache flags agree with precacheOrder
  const pre = new Set(m.precacheOrder.map(x => P.normalize(P.join(app, x.split('?')[0]))));
  for (const f of sortKeys(m.modules)) if (m.modules[f].precache !== pre.has(f)) fails.push(`${sourceFile(app)}: ${f} precache=${m.modules[f].precache} but PRECACHE_ASSETS ${pre.has(f) ? 'lists' : 'does not list'} it`);
  // order
  const oc = order(m, root, o.texts); info.order = oc; oc.errors.forEach(x => fails.push('order: ' + x));
  // review (C13) and the extracted fields (C15)
  if (!o.skipReview) {
    const rv = review(root, app, m); info.review = rv;
    rv.unreviewed.forEach(e => lines.push(`§DEPS_UNREVIEWED from=${e.from} to=${e.to} class=${e.cls} names=${e.names.join(',') || '-'} at=${e.at} (a person puts it in deps / uses / notDeps of ${e.from})`));
    info.shaOk = rv.sha === m.depsReview.tool;
    if (!rv.unreviewed.length && !info.shaOk) lines.push(`§DEPS_REVIEW_STALE tool_sha_now=${rv.sha} depsReview.tool=${m.depsReview.tool || '-'} (the order-forcing list changed since the review; re-read it, then set depsReview)`);
    const hand = []; for (const [from, rec] of Object.entries(m.modules).concat(Object.entries(m.inline))) for (const d of rec.deps) if (!rv.forcing.some(e => e.from === from && e.to === d)) hand.push(from + '->' + d);
    hand.forEach(x => lines.push('§DEPS_HAND ' + x)); info.hand = hand.length;
    const files = Object.keys(m.modules), wit = witnessesOf(root, app, files); let ownerBad = 0;
    for (const f of files) {
      const want = /\.m?js$/.test(f) && fs.existsSync(path.join(root, moduleFile(root, f))) ? ownerOf(read(moduleFile(root, f))) : '';   // J6-L3: sw.js is read from its source
      if (JSON.stringify(want) !== JSON.stringify(m.modules[f].owner)) { ownerBad++; lines.push(`§MANIFEST_C15_MISS module=${f} field=owner manifest=${JSON.stringify(m.modules[f].owner)} extractor=${JSON.stringify(want)}`); }
    }
    info.ownerBad = ownerBad;
    info.ownerGap = files.filter(f => m.modules[f].owner === '' && /\.m?js$/.test(f) && !/(^|\/)lib\//.test(f)); info.witGap = files.filter(f => !wit.get(f).length && /\.m?js$/.test(f) && !/(^|\/)lib\//.test(f));
    lines.push(`§MANIFEST_OWNER_GAP app=${app} n=${info.ownerGap.length} modules=${info.ownerGap.join(',')}`);
    lines.push(`§MANIFEST_WITNESS_GAP app=${app} n=${info.witGap.length} modules=${info.witGap.join(',')}`);
  }
  info.manifest = m;
  return { lines, fails, info };
}

/** Declared-order refusals: unknown target, cycle, a deps target that loads after its reader on a page where both are tags (or after an
 *  inline reader's body), a boot module that depends on a lazy one. */
function order(m, root, texts) {
  const errors = []; let judged = 0;
  const { b0 } = expand(m), by = new Map(b0.modules.map(x => [x.file, x]));
  const G = GM(), R = require('./page_refs.js');
  // WO-2: a module loads at its tag OR (a `desk` site) at the `_desk(run)` call that writes it (G.sitePlaces: `key` in the manifest's own counting, `pos` a byte offset in the page as it stands).
  //   A tag keeps its `at`, so a manifest whose order was changed (a test's copy) is judged exactly as before; only a desk site needs the page, and only a page that has one is read.
  const rd = f => texts && texts.has(f) ? texts.get(f) : fs.readFileSync(path.join(root, f), 'utf8'), places = new Map();
  const placeAt = (f, page, what) => { const x = by.get(f); const s = x && x.sites.find(z => (z.kind === 'tag' || z.kind === 'desk') && z.in === page); if (!s) return null;
    if (s.kind === 'tag') return what === 'key' ? s.at : (places.has(page) || places.set(page, G.sitePlaces(page, rd(page))), (places.get(page)[s.at] || {}).pos);
    if (!places.has(page)) places.set(page, G.sitePlaces(page, rd(page)));
    const p = places.get(page)[s.at]; return p ? p[what] : null; };
  const tagAt = (f, page) => placeAt(f, page, 'key');
  for (const x of b0.modules) for (const d of x.deps) {
    judged++;
    const dm = by.get(d); if (!dm) { errors.push(x.file + ' depends on unknown ' + d); continue; }
    if (x.load === 'boot' && dm.load === 'lazy') errors.push(`${x.file} (boot) depends on ${d}, which is lazy`);
    for (const pg of b0.pages) { const a = tagAt(x.file, pg), b = tagAt(d, pg); if (a != null && b != null && b > a) errors.push(`${pg}: ${d} loads after ${x.file}, which depends on it`); }
  }
  // cycles over deps
  const state = new Map(), visit = (f, stack) => { if (state.get(f) === 2) return; if (state.get(f) === 1) { errors.push('cycle: ' + stack.concat(f).join(' -> ')); return; } state.set(f, 1); for (const d of (by.get(f) || { deps: [] }).deps) visit(d, stack.concat(f)); state.set(f, 2); };
  for (const f of by.keys()) visit(f, []);
  // inline readers: the body must come after the dep's tag on its page (a type=module body runs after every classic tag)
  const read = f => texts && texts.has(f) ? texts.get(f) : fs.readFileSync(path.join(root, f), 'utf8');
  for (const [id, rec] of Object.entries(m.inline)) {
    const [page, n] = id.split('#inline'), src = read(page), body = R.readHtml(src).inline[+n];
    for (const d of rec.deps) {
      judged++;
      const dm = by.get(d); if (!dm) { errors.push(id + ' depends on unknown ' + d); continue; }
      if (!body) { errors.push(id + ': the page has no inline script #' + n); continue; }
      if (dm.load === 'lazy') { errors.push(`${id} (the page) depends on ${d}, which is lazy`); continue; }
      const at = tagAt(d, page); if (at == null) continue;
      const dsk = (by.get(d).sites.find(z => z.kind === 'desk' && z.in === page));   // WO-2: a desk site loads at its run's call
      const tg = dsk ? { start: placeAt(d, page, 'pos') } : (G.readSites(page, src) || [])[at];
      if (!/module/i.test(body.type || '') && tg && tg.start != null && tg.start > body.start) errors.push(`${page}: ${d} loads after inline script #${n} (line ${src.slice(0, body.start).split('\n').length}), which depends on it`);
    }
  }
  return { judged, errors };
}

/**
 * One-time: today's files -> a B1 manifest (B0's reader), deps from the reviewed candidate list.
 * @param {{notDeps?:string[], asUses?:string[], by?:string, on?:string}} o - "from>to" pairs a person moved out of deps
 */
function init(root, app, o) {
  o = o || {};
  const G = GM(), { manifest: b0, frames } = G.buildApp(root, app), fails = [];
  const m = { app, schema: 1, sw: b0.sw, cacheVersion: b0.cacheVersion, depsDeclared: true, depsReview: { by: o.by || '', on: o.on || '', tool: '' }, modules: {}, inline: {}, order: {}, precacheOrder: b0.precacheOrder.slice() };
  for (const x of b0.modules) {
    m.modules[x.file] = { load: x.load, lazyGroup: x.lazyGroup, precache: x.precache, deps: [], uses: [], notDeps: [], owner: '' };
  }
  for (const f of frames.keys()) if (f !== b0.sw) m.order[f] = [];
  for (const x of b0.modules) for (const s of x.sites) m.order[s.in][s.at] = Object.assign({ kind: s.kind, as: s.as }, s.onerror != null ? { onerror: s.onerror } : {}, s.q ? { q: s.q } : {}, s.keep ? { keep: s.keep } : {},
    s.kind === 'inline' && x.file === b0.sw ? { pin: true } : {});   // the address the service worker is registered under: no bump raises it
  const not = new Set(o.notDeps || []), uses = new Set(o.asUses || []);
  const rv = review(root, app, m);
  for (const e of rv.r.edges) {
    const rec = recOf(m, e.from) || (m.inline[e.from] = { deps: [], uses: [], notDeps: [] }), k = e.from + '>' + e.to;
    const list = not.has(k) ? 'notDeps' : (uses.has(k) || !(e.cls === 'load' || e.cls === 'load-guarded')) ? 'uses' : 'deps';
    rec[list] = [...new Set([...rec[list], e.to])].sort();
  }
  [...not, ...uses].filter(k => !rv.r.edges.some(e => e.from + '>' + e.to === k)).forEach(k => fails.push('--not-deps / --as-uses names no candidate edge: ' + k));
  m.depsReview.tool = rv.sha;
  const lines = []; refresh(root, app, m, lines);
  return { m, fails, lines, counts: { deps: Object.values(m.modules).concat(Object.values(m.inline)).reduce((n, r) => n + r.deps.length, 0), notDeps: Object.values(m.modules).concat(Object.values(m.inline)).reduce((n, r) => n + r.notDeps.length, 0), uses: Object.values(m.modules).concat(Object.values(m.inline)).reduce((n, r) => n + r.uses.length, 0) } };
}


/**
 * B3-OUT (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B3-OUT BUILD SPEC" §1-3; bim-ootb #3379). ONE TIME, like init: bring files OUTSIDE the app folder that
 * load its modules (the landing page, a root loader, capex/index.html) into the app's modules.json, so a bump writes them like the app's own pages. Reads each file with the
 * B0 reader, appends its sites to `order` in file order, adds a `modules` line for a target the list lacks, classifies the NEW order edges as init does (the session's --as-uses / --not-deps), and places the marker pair round the tags.
 * Nothing else in an adopted file is written. Refuses a file that is missing, under lib/ or tests/, FROZEN, or already in any app's `order`.
 * @param {string} root @param {string} app @param {string[]} files
 * @param {{notDeps?:string[], asUses?:string[], by?:string, on?:string}} [o]
 * @returns {{m:object, fails:string[], lines:string[], texts:Map<string,string>}} texts: the adopted pages with their marker pair (the caller hands them to write())
 */
function adopt(root, app, files, o) {
  o = o || {};
  const G = GM(), R = require('./page_refs.js'), fails = [], lines = [], texts = new Map();
  const m = JSON.parse(fs.readFileSync(path.join(root, sourceFile(app)), 'utf8'));
  const exists = f => fs.existsSync(path.join(root, f)), read = f => fs.readFileSync(path.join(root, f), 'utf8');
  const owner = new Map();
  for (const a of G.APPS) if (hasSource(root, a)) { const x = a === app ? m : JSON.parse(read(sourceFile(a))); for (const f of Object.keys(x.order)) owner.set(f, a); owner.set(x.sw, a); }
  files = [...new Set(files.map(f => P.normalize(f.replace(/^\.\//, ''))))];
  if (!files.length) fails.push('--adopt needs at least one file');
  for (const f of files) {
    if (!exists(f)) fails.push(`${f}: no such file`);
    else if (/(^|\/)(lib|tests?)\//.test(f)) fails.push(`${f}: under lib/ or tests/ (never a referrer the generator writes)`);
    else if (G.FROZEN.includes(f)) fails.push(`${f}: FROZEN (decision B3-Q3): counted, never owned, never written`);
    else if (owner.has(f)) fails.push(`${f}: already owned by ${owner.get(f)} (${sourceFile(owner.get(f))} order or sw)`);
    else if (!/\.(html|m?js)$/.test(f)) fails.push(`${f}: neither a page nor a .js loader`);
  }
  if (fails.length) return { m, fails, lines, texts };
  const pre = new Set(m.precacheOrder.map(e => P.normalize(P.join(app, e.split('?')[0]))));
  const touched = new Map();   // target -> the first adopted file naming it
  for (const f of files) {
    let src = read(f); const sites = G.readSites(f, src);
    if (!sites || !sites.length) { fails.push(`${f}: ${sites ? 'no script tag or ?v= literal in it' : 'cannot parse it'}`); continue; }
    m.order[f] = sites.map((s, at) => {
      const ext = /^[a-z][a-z0-9+.-]*:|^\/\//i.test(s.as);
      let t = ext ? s.as : P.normalize(P.join(P.dirname(f), s.as));
      if (!ext && !f.endsWith('.html') && !exists(t) && exists(P.normalize(P.join(app, s.as)))) t = P.normalize(P.join(app, s.as));   // a loader's literal: fetched from the page's folder
      if (!ext && !exists(t)) lines.push(`§ADOPT_MISSING file=${f} site=${at} as=${s.as} target=${t} (a tag for a file that is not on disk is kept as it is, listed as a module, counted by §MANIFEST_MISSING)`);
      if (!touched.has(t)) touched.set(t, f);
      return Object.assign({ kind: s.kind, as: s.as }, s.onerror != null ? { onerror: s.onerror } : {}, s.q ? { q: s.q } : {}, s.keep ? { keep: s.keep } : {});
    });
    if (f.endsWith('.html')) {   // the marker pairs: a group of tags (a new group where two tags are more than 25 lines apart, as B2 / B3 placed them) from its first tag's line to its last tag's line
      const tags = R.readHtml(src).tags, line = i => src.slice(0, i).split('\n').length, groups = [];
      tags.forEach((t, k) => { if (!k || line(t.start) - line(tags[k - 1].end) > 25) groups.push([]); groups[groups.length - 1].push(t); });
      if (src[src.length - 1] !== '\n') src += '\n';
      for (const g of groups.reverse()) {
        const b = src.lastIndexOf('\n', g[0].start - 1) + 1, e0 = src.indexOf('\n', g[g.length - 1].end), e = e0 < 0 ? src.length : e0 + 1;
        src = src.slice(0, b) + `<!-- §MANIFEST:BEGIN ${app} tags (script tags here are written by scripts/gen_manifest.js from ${sourceFile(app)}; comments are yours) -->\n` + src.slice(b, e) + `<!-- §MANIFEST:END ${app} tags -->\n` + src.slice(e);
      }
      if (groups.length) texts.set(f, src);
    }
  }
  if (fails.length) return { m, fails, lines, texts };
  // modules: a line for each new target (B4-HASH: no `v`; the code is written by write())
  const oldMods = new Set(Object.keys(m.modules));
  for (const [t, f0] of touched) if (!m.modules[t]) m.modules[t] = { load: 'lazy', lazyGroup: f0, precache: pre.has(t), deps: [], uses: [], notDeps: [], owner: '' };
  for (const t of touched.keys()) {
    const at = [];   // [site] of every site of t, old and new
    for (const f of Object.keys(m.order)) for (const s of m.order[f]) if (targetOf(m, f, s.as) === t) at.push({ f, s });
    if (at.some(x => x.s.kind === 'tag') && m.modules[t].load === 'lazy') { m.modules[t].load = 'boot'; m.modules[t].lazyGroup = null; }
    else if (m.modules[t].load === 'lazy' && !m.modules[t].lazyGroup) m.modules[t].lazyGroup = at[0].f;
  }
  // the NEW edges: the deps candidate tool proposes, a person confirms (B-5). Same default as init: a load edge is `deps`, anything else `uses`; --as-uses / --not-deps move one.
  const not = new Set(o.notDeps || []), uses = new Set(o.asUses || []), rv0 = review(root, app, m);
  for (const e of rv0.r.edges.filter(e => e.state === 'new')) {
    const rec = recOf(m, e.from) || (m.inline[e.from] = { deps: [], uses: [], notDeps: [] }), k = e.from + '>' + e.to;
    const list = not.has(k) ? 'notDeps' : (uses.has(k) || !(e.cls === 'load' || e.cls === 'load-guarded')) ? 'uses' : 'deps';
    rec[list] = [...new Set([...rec[list], e.to])].sort();
    if (FORCING.has(e.cls)) lines.push(`§ADOPT_EDGE from=${e.from} to=${e.to} class=${e.cls} names=${e.names.join(',') || '-'} at=${e.at} order=${e.order} -> ${list}`);
  }
  [...not, ...uses].filter(k => !rv0.r.edges.some(e => e.state === 'new' && e.from + '>' + e.to === k)).forEach(k => fails.push('--not-deps / --as-uses names no new candidate edge: ' + k));
  const rv1 = review(root, app, m);
  m.depsReview.tool = rv1.sha; if (o.by) m.depsReview.by = o.by; if (o.on) m.depsReview.on = o.on;
  refresh(root, app, m, lines);
  const sitesN = files.reduce((n, f) => n + m.order[f].length, 0);
  lines.push(`§MANIFEST_ADOPT app=${app} files=${files.join(',')} sites=${sitesN} modules_added=${[...touched.keys()].filter(t => !oldMods.has(t)).length} modules_touched=${touched.size} marker_pairs=${[...texts.values()].reduce((n, t) => n + (t.match(/§MANIFEST:BEGIN/g) || []).length, 0)} new_forcing=${rv0.r.edges.filter(e => e.state === 'new' && FORCING.has(e.cls)).length} tool_sha=${m.depsReview.tool}`);
  return { m, fails, lines, texts };
}

module.exports = { SW_SLOT, swServed, swGenerate, swOutsideNames, fsIo, gitIo, moduleFile, adopt, SCHEMA, PHONE_GROUPS, sourceFile, hasSource, serialize, expand, targetOf, hash8, EXTERNAL, align, write, check, staleSites, staleCodes, order, init, refresh, review, ownerOf, witnessesOf, FORCING, BEGIN_TAGS, END_TAGS, BEGIN_PRE, END_PRE };
