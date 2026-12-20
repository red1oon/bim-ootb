#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B0 BUILD SPEC" (bim-ootb #3195).
// ISSUE: the same module lists are kept by hand in several places: page <script> tags, 'file?v=N' lists in lazy loaders,
//        each service worker's PRECACHE_ASSETS and CACHE_VERSION. Nothing says they can be rebuilt from ONE list per app.
// WHAT:  B0, CHECK MODE ONLY. Builds one manifest per app (viewer/, erp/, modeller/) FROM today's files, then regenerates every
//        owned file from that manifest and compares with the committed bytes. It WRITES NOTHING in the tree: no page, loader or
//        sw.js is changed and no manifest is committed (--out writes the manifests to a file you name, outside the tree).
//        The generator owns whole SITES (a whole script tag, a whole string literal, the CACHE_VERSION literal) and writes each
//        from manifest fields with one fixed spelling; the rest of the file is the frame. Dependencies are NOT declared today:
//        deps is [] everywhere and the order check prints NOT-JUDGED, never PASS.
// USE:   node scripts/gen_manifest.js --check [--root DIR] [--out FILE]
// EXIT:  0 every owned file regenerates byte-identical · 1 a file differs / a list is not plain literals / schema / unstable
// B4-HASH (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B4-HASH BUILD SPEC"; bim-ootb #3397): in a source app (a modules.json) every `?v=` is the first 8 hex of the SHA-256 of the file it names,
//        written by --write / scripts/bump.js and REFUSED when stale by --check ("<file> changed but <page>:<line> still says ?v=<old>; run: node scripts/bump.js <file> --write"). modules.json holds no `v`.
// J6-L3 (bim-compiler prompts/JASAD_ROADMAP.md §J6-L3; bim-ootb #4243): the committed worker is <app>/sw.src.js (modules.json `sw`), its CACHE_VERSION literal the slot 'v0'. --sw WRITES the served
//        <app>/sw.js (gitignored) with CACHE_VERSION derived from the files (scripts/lib/manifest_source.js swGenerate); the deploy job, CI and scripts/dev.js run it. --check reports it (§MANIFEST_SW).
// Read the log after every run: the §MANIFEST_* lines are the result, the exit code is not.
// Witness: scripts/tests/witness_manifest_roundtrip.js (W-MANIFEST-ROUNDTRIP).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const R = require('./lib/page_refs.js');
const MS = require('./lib/manifest_source.js'), { trackedFiles } = require('./lib/tracked_files.js');
const P = path.posix;

const APPS = ['viewer', 'erp', 'modeller'];   // a folder with a tracked sw.js that Part B names (decision D1)
// B3-OUT (bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part B, "B3-OUT BUILD SPEC", decision B3-Q3, owner 2026-11-21): a file that holds `?v=` sites, belongs to
//   no app and is never written. archive/gallery.html is an old copy of the landing page: counted by the witness (C22), never owned, never bumped (C23).
const FROZEN = ['archive/gallery.html'];
const SKIP_JS = /(^|\/)(lib|node_modules|tests?)\/|\.min\.js$|witness|(^|\/)sw(\.src)?\.js$/;   // J6-L3: sw.src.js is the worker's committed source
const SITE = { type: 'object', required: ['in', 'at', 'kind', 'as', 'v'], additionalProperties: false, properties: {
  in: { type: 'string', minLength: 1 }, at: { type: 'integer', minimum: 0 }, kind: { enum: ['tag', 'asset', 'inline', 'lazy', 'desk', 'hint'] },
  as: { type: 'string', minLength: 1 }, v: { type: ['string', 'null'] }, onerror: { type: 'string' }, q: { enum: ['"', '`'] }, keep: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 } } };
const SCHEMA = { type: 'object', additionalProperties: false,
  required: ['app', 'sw', 'cacheVersion', 'depsDeclared', 'pages', 'loaders', 'modules', 'precacheOrder'],
  properties: {
    app: { enum: APPS }, sw: { type: 'string' }, cacheVersion: { type: 'string', pattern: '^v\\d+$' }, depsDeclared: { type: 'boolean' },
    pages: { type: 'array', items: { type: 'string' } }, loaders: { type: 'array', items: { type: 'string' } },
    precacheOrder: { type: 'array', minItems: 1, items: { type: 'string' } },
    modules: { type: 'array', minItems: 1, items: { type: 'object', additionalProperties: false,
      required: ['file', 'deps', 'load', 'lazyGroup', 'precache', 'v', 'sites'],
      properties: { file: { type: 'string', minLength: 1 }, deps: { type: 'array', items: { type: 'string' } }, load: { enum: ['boot', 'lazy'] },
        lazyGroup: { type: ['string', 'null'] }, precache: { type: 'boolean' }, v: { type: ['string', 'null'] }, sites: { type: 'array', minItems: 1, items: SITE } } } } } };

/**
 * The sites of one owned file, in file order. A page: script tags, versioned assets, whole literals in its JS inline bodies.
 * Any other file (a loader): whole 'file?v=N' literals. Returns null when a loader does not parse (counted in notes.parseFail).
 * @returns {null|{start:number,end:number,kind:string,as:string,v:(number|null),onerror?:string,q?:string}[]}
 */
function readSites(file, src, notes) {
  notes = notes || { parseFail: [], nonCanonical: [], partial: 0, nonJsInline: 0, unversionedTags: 0, inlineSites: 0 };
  const sites = [];
  if (file.endsWith('.html')) {
    const h = R.readHtml(src);
    for (const t of h.tags) {
      if (!t.canonical) notes.nonCanonical.push(file + ': ' + t.raw.slice(0, 120));
      if (t.v == null) notes.unversionedTags++;
      const s = { start: t.start, end: t.end, kind: 'tag', as: t.as, v: t.v }; if (t.onerror != null) s.onerror = t.onerror; if (t.keep) s.keep = t.keep; sites.push(s);
    }
    for (const a of h.assets) sites.push({ start: a.start, end: a.end, kind: 'asset', as: a.as, v: a.v });
    for (const a of h.hints) { if (!a.canonical) notes.nonCanonical.push(file + ': ' + a.raw.slice(0, 120)); sites.push({ start: a.start, end: a.end, kind: 'hint', as: a.as, v: a.v }); }   // WO-33
    for (const b of h.inline) {
      if (b.type && !/javascript|module/i.test(b.type)) { notes.nonJsInline++; continue; }   // importmap, json …: not JS, counted
      const j = R.readJsSites(src.slice(b.start, b.end), b.start);
      if (!j.parsed) { notes.parseFail.push(file + ' (inline script at byte ' + b.start + ')'); continue; }
      notes.partial += j.partial; notes.inlineSites += j.sites.length;
      for (const s of j.sites) sites.push(Object.assign({ start: s.start, end: s.end, kind: s.desk ? 'desk' : 'inline', as: s.as, v: s.v }, s.q === "'" ? {} : { q: s.q }, s.desk ? { run: s.desk.run, idx: s.desk.idx } : {}));   // WO-2: run/idx stay in memory, never in the manifest
    }
    return sites.sort((a, b) => a.start - b.start);
  }
  const j = R.readJsSites(src);
  if (!j.parsed) { notes.parseFail.push(file); return null; }
  notes.partial += j.partial;
  return j.sites.map(s => Object.assign({ start: s.start, end: s.end, kind: 'lazy', as: s.as, v: s.v }, s.q === "'" ? {} : { q: s.q }));
}

/** A service worker's slots: each PRECACHE_ASSETS entry {sw:'precache',i} and the CACHE_VERSION literal {sw:'cv'}, in file order. */
function swFrame(swFile, swSrc, notes) {
  notes = notes || { parseFail: [], swProblems: [] };
  const sw = R.readSw(swSrc);
  if (!sw.parsed) notes.parseFail.push(swFile);
  if (sw.parsed && (!sw.cacheVersion || sw.cacheVersionCount !== 1)) notes.swProblems.push(swFile + ": CACHE_VERSION must be exactly one  const CACHE_VERSION = 'v<digits>'");
  if (sw.parsed && !sw.precache) notes.swProblems.push(swFile + ': PRECACHE_ASSETS array not found');
  if (sw.nonLiteral) notes.swProblems.push(swFile + ': ' + sw.nonLiteral + ' PRECACHE_ASSETS element(s) are not plain string literals');
  const pre = sw.precache || [];
  if (pre.some(e => e.q !== "'")) notes.swProblems.push(swFile + ': a PRECACHE_ASSETS entry is not single-quoted');
  const slots = pre.map((e, i) => ({ start: e.start, end: e.end, sw: 'precache', i }));
  if (sw.cacheVersion) slots.push({ start: sw.cacheVersion.start, end: sw.cacheVersion.end, sw: 'cv' });
  return { sw, pre, slots: slots.sort((a, b) => a.start - b.start) };
}

/**
 * Build one app's manifest and the frames of its owned files.
 * @param {string} root - bim-ootb tree
 * @param {string} app - 'viewer' | 'erp' | 'modeller'
 * @returns {{manifest:object, frames:Map<string,{src:string,slots:object[]}>, notes:object}}
 *   frames: per owned file, its committed text and the slots (byte ranges) the generator fills; a slot of sw.js is
 *   {start,end,sw:'precache',i} or {start,end,sw:'cv'}; any other slot is filled by the manifest site with the same `at`.
 */
function buildApp(root, app, opts) {
  opts = opts || {};
  const ls = trackedFiles(root, app + '/');
  const read = f => fs.readFileSync(path.join(root, f), 'utf8'), exists = f => fs.existsSync(path.join(root, f));
  const notes = { parseFail: [], nonCanonical: [], resolveDiff: [], partial: 0, nonJsInline: 0, unversionedTags: 0, inlineSites: 0, external: 0, missing: [], swProblems: [] };
  const frames = new Map(), perFile = [];
  const pages = ls.filter(f => f.endsWith('.html') && !/(^|\/)(lib|tests?)\//.test(f));
  for (const pg of pages) {
    const src = read(pg), sites = readSites(pg, src, notes);
    if (sites.length) perFile.push({ file: pg, src, sites, base: P.dirname(pg) });   // a page with no site is not owned
  }
  // B3-OUT: the files outside the app folder that the app's modules.json owns (index.html, import_own.js, capex/index.html) are read like the app's own; the list
  //   is the manifest's `order` keys (opts.manifest: one not yet on disk, e.g. --adopt's), never a guess about which files outside the folder load a module
  const outside = (opts.manifest || (MS.hasSource(root, app) ? JSON.parse(read(MS.sourceFile(app))) : null) || { order: {} }).order;
  const extra = Object.keys(outside).filter(f => !f.startsWith(app + '/') && exists(f)).sort();
  for (const f of extra.filter(f => f.endsWith('.html'))) {
    const src = read(f), sites = readSites(f, src, notes);
    if (sites.length) perFile.push({ file: f, src, sites, base: P.dirname(f) });
  }
  const pageHas = new Set(perFile.filter(f => f.sites.length).map(f => f.file)), loaders = [];
  for (const f of extra.filter(f => !f.endsWith('.html'))) {
    const src = read(f), sites = readSites(f, src, notes);
    if (!sites || !sites.length) continue;
    loaders.push(f); perFile.push({ file: f, src, base: P.dirname(f), loader: true, sites });
  }
  for (const f of ls.filter(f => f.endsWith('.js') && !SKIP_JS.test(f))) {
    const src = read(f); if (src.indexOf('?v=') < 0) continue;
    const sites = readSites(f, src, notes);
    if (!sites || !sites.length) continue;
    loaders.push(f);
    perFile.push({ file: f, src, base: P.dirname(f), loader: true, sites });
  }
  // the service worker: J6-L3 (bim-ootb #4243) its committed source <app>/sw.src.js (modules.json `sw`); the served sw.js is generated from it (--sw) and never read here
  const swFile = MS.hasSource(root, app) ? JSON.parse(read(MS.sourceFile(app))).sw : (exists(app + '/sw.src.js') ? app + '/sw.src.js' : app + '/sw.js'), swSrc = read(swFile), swf = swFrame(swFile, swSrc, notes), sw = swf.sw, pre = swf.pre;
  frames.set(swFile, { src: swSrc, slots: swf.slots });
  const precached = new Set(pre.map(e => P.normalize(P.join(app, e.as.split('?')[0]))));

  // modules, in first-appearance order: the pages with the most tags first, then the loaders
  perFile.sort((a, b) => (a.loader ? 1 : 0) - (b.loader ? 1 : 0) || b.sites.filter(s => s.kind === 'tag').length - a.sites.filter(s => s.kind === 'tag').length || (a.file < b.file ? -1 : 1));
  const mods = new Map();
  for (const f of perFile) {
    f.sites.sort((a, b) => a.start - b.start);
    frames.set(f.file, { src: f.src, slots: f.sites.map(s => ({ start: s.start, end: s.end })) });
    f.sites.forEach((s, at) => {
      const ext = /^[a-z][a-z0-9+.-]*:|^\/\//i.test(s.as);   // a CDN / absolute URL: keyed by the URL itself, never a file of the tree
      let target = ext ? s.as : P.normalize(P.join(f.base, s.as));
      if (ext) notes.external++;
      if (!ext && f.loader && !exists(target)) {          // a loader's literal is fetched relative to the PAGE that runs it, not to the loader
        const alt = P.normalize(P.join(app, s.as));
        if (exists(alt)) { notes.resolveDiff.push(f.file + ' ' + s.as); target = alt; }
      }
      if (!ext && !exists(target)) notes.missing.push(f.file + ' -> ' + target);
      if (!mods.has(target)) mods.set(target, { file: target, deps: [], load: 'lazy', lazyGroup: null, precache: precached.has(target), v: null, sites: [] });
      const site = { in: f.file, at, kind: s.kind, as: s.as, v: s.v };
      if (s.onerror != null) site.onerror = s.onerror; if (s.q) site.q = s.q; if (s.keep) site.keep = s.keep;
      mods.get(target).sites.push(site);
    });
  }
  for (const m of mods.values()) {
    if (m.sites.some(s => s.kind === 'tag' || s.kind === 'desk')) m.load = 'boot'; else m.lazyGroup = m.sites[0].in;
    const vs = new Set(m.sites.map(s => s.v)); m.v = vs.size === 1 ? m.sites[0].v : null;   // D3: one v only when every site agrees
  }
  const manifest = { app, sw: swFile, cacheVersion: sw.cacheVersion ? sw.cacheVersion.value : '', depsDeclared: false,
    pages: [...pageHas].sort(), loaders: loaders.sort(), modules: [...mods.values()], precacheOrder: pre.map(e => e.as) };
  return { manifest, frames, notes };
}

/**
 * WO-2: where each tag / desk site of one page LOADS (null for any other site), indexed like the manifest's `at`. A tag loads at its own place; a `desk` site at the `_desk(run)` call
 * that writes it, and the files of one run in the order the gate writes them. Two numbers per site:
 *   key = a place in the manifest's own counting (a tag: its `at`; a desk site: the `at` of the last site of the page before its run's call, + .5 + idx/1000), so the order check can compare it with a tag's `at`
 *   pos = a byte offset in the page (a tag: where it starts; a desk site: its run's call + idx/1000), for comparing with an inline script's body.
 * @returns {({key:number,pos:number}|null)[]}
 */
function sitePlaces(page, src) {
  const sites = readSites(page, src, null), calls = R.readDeskCalls(src);
  return sites.map((s, i) => {
    if (s.kind === 'tag') return { key: i, pos: s.start };
    if (s.kind !== 'desk' || !calls.has(s.run)) return null;
    const c = calls.get(s.run); let last = -1; sites.forEach((z, k) => { if (z.start < c) last = k; });
    return { key: last + 0.5 + s.idx / 1000, pos: c + s.idx / 1000 };
  });
}

/** One site's text, from manifest fields only. */
function renderSite(s) {
  const ref = s.as + (s.v == null ? '' : '?v=' + s.v);
  if (s.kind === 'tag') return R.renderTag(s);
  if (s.kind === 'hint') return R.renderHint(s);   // WO-33
  if (s.kind === 'asset') return ref;
  const q = s.q || "'"; return q + ref + q;
}

/**
 * Regenerate one owned file from the manifest (after a JSON round trip of it) and that file's frame.
 * @returns {{ok:boolean, text:string, why?:string}}
 */
function regenerate(manifest, frames, file, asIs) {   // asIs: the caller already holds a JSON-round-tripped copy (the witness's 700-site loop)
  const m = asIs ? manifest : JSON.parse(JSON.stringify(manifest)), fr = frames.get(file);
  if (!fr) return { ok: false, text: '', why: 'not an owned file' };
  let fill;
  if (file === m.sw) fill = sl => sl.sw === 'cv' ? "'" + m.cacheVersion + "'" : (sl.i < m.precacheOrder.length ? "'" + m.precacheOrder[sl.i] + "'" : null);
  else {
    const at = new Map();
    for (const mod of m.modules) for (const s of mod.sites) if (s.in === file) { if (at.has(s.at)) return { ok: false, text: '', why: 'two sites at place ' + s.at }; at.set(s.at, s); }
    if (at.size !== fr.slots.length) return { ok: false, text: '', why: 'the manifest has ' + at.size + ' sites for ' + fr.slots.length + ' places' };
    fill = (sl, i) => at.has(i) ? renderSite(at.get(i)) : null;
  }
  if (file === m.sw && m.precacheOrder.length !== fr.slots.filter(s => s.sw === 'precache').length) return { ok: false, text: '', why: 'precacheOrder has ' + m.precacheOrder.length + ' entries for ' + fr.slots.filter(s => s.sw === 'precache').length + ' places' };
  let out = '', pos = 0;
  for (let i = 0; i < fr.slots.length; i++) {
    const sl = fr.slots[i], t = fill(sl, i);
    if (t == null) return { ok: false, text: '', why: 'no manifest entry for place ' + i };
    out += fr.src.slice(pos, sl.start) + t; pos = sl.end;
  }
  return { ok: true, text: out + fr.src.slice(pos) };
}

/** The frame: the file with every site cut out (what the generator does NOT own). */
function frameText(fr) { let out = '', pos = 0; for (const sl of fr.slots) { out += fr.src.slice(pos, sl.start); pos = sl.end; } return out + fr.src.slice(pos); }

/**
 * Load-order check against DECLARED deps. With none declared it judges nothing and says so.
 * @returns {{judged:number, errors:string[]}}
 */
function checkOrder(manifest) {
  const by = new Map(manifest.modules.map(m => [m.file, m])), errors = []; let judged = 0;
  const tagAt = (m, page) => { const s = m.sites.find(x => x.kind === 'tag' && x.in === page); return s ? s.at : null; };
  for (const m of manifest.modules) for (const d of m.deps) {
    judged++;
    const dm = by.get(d); if (!dm) { errors.push(m.file + ' depends on unknown ' + d); continue; }
    if (dm.deps.includes(m.file)) errors.push('cycle: ' + m.file + ' <-> ' + d);
    for (const pg of manifest.pages) { const a = tagAt(m, pg), b = tagAt(dm, pg); if (a != null && b != null && b > a) errors.push(pg + ': ' + d + ' loads after ' + m.file + ', which depends on it'); }
  }
  return { judged, errors };
}

/** Everything --check does for one tree. */
function check(root) {
  const Ajv = require(path.join(__dirname, '..', 'node_modules', 'ajv')), validate = new Ajv({ allErrors: true, allowUnionTypes: true }).compile(SCHEMA);
  const apps = [], lines = [], fails = [];
  const tot = { files: 0, identical: 0, tag: 0, asset: 0, inline: 0, lazy: 0, desk: 0, hint: 0, precache: 0 };
  for (const app of APPS) {
    const a = buildApp(root, app), b = buildApp(root, app), m = a.manifest;
    if (JSON.stringify(m) !== JSON.stringify(b.manifest)) fails.push(app + ': two runs gave different manifests');
    if (!validate(m)) fails.push(app + ': schema: ' + new Ajv().errorsText(validate.errors));
    a.notes.parseFail.forEach(f => fails.push(app + ': cannot parse ' + f));
    a.notes.swProblems.forEach(f => fails.push(f));
    for (const [file, fr] of a.frames) {
      tot.files++;
      const g = regenerate(m, a.frames, file);
      if (g.ok && g.text === fr.src) { tot.identical++; continue; }
      let line = 0, i = 0; if (g.ok) { while (i < g.text.length && g.text[i] === fr.src[i]) i++; line = fr.src.slice(0, i).split('\n').length; }
      fails.push(file + (g.ok ? ':' + line + ' differs from what the manifest writes; canonical: ' + JSON.stringify(g.text.slice(i, i + 100)) + ' committed: ' + JSON.stringify(fr.src.slice(i, i + 100)) : ': ' + g.why));
    }
    const k = { tag: 0, asset: 0, inline: 0, lazy: 0, desk: 0, hint: 0 }, sitesOf = m.modules.reduce((n, x) => n + x.sites.length, 0);
    m.modules.forEach(x => x.sites.forEach(s => k[s.kind]++));
    Object.keys(k).forEach(x => { tot[x] += k[x]; }); tot.precache += m.precacheOrder.length;
    const boot = m.modules.filter(x => x.load === 'boot'), lazy = m.modules.filter(x => x.load === 'lazy');
    const pinned = new Set(); if (MS.hasSource(root, app)) { const mj = JSON.parse(fs.readFileSync(path.join(root, MS.sourceFile(app)), 'utf8')); for (const f of Object.keys(mj.order)) mj.order[f].forEach((z, at) => { if (z.pin) pinned.add(f + '#' + at); }); }
    const dis = m.modules.filter(x => new Set(x.sites.filter(s => s.v != null && !pinned.has(s.in + '#' + s.at)).map(s => s.v)).size > 1);   // B4-HASH: a module whose sites carry two different codes (a code is one per file; a pinned register line keeps its own literal)
    const modFiles = new Set(m.modules.map(x => x.file)), preFiles = m.precacheOrder.map(e => P.normalize(P.join(app, e.split('?')[0])));
    const dup = m.precacheOrder.length - new Set(m.precacheOrder).size, mjs = m.precacheOrder.filter(e => /^plugins\/.*\.mjs$/.test(e)).length;
    const mjsDisk = app === 'erp' ? trackedFiles(root, 'erp/plugins/').filter(f => f.endsWith('.mjs')).length : 0;
    lines.push(`§MANIFEST_APP app=${app} pages=${m.pages.length} loaders=${m.loaders.length} modules=${m.modules.length} boot=${boot.length} lazy=${lazy.length} sites=${sitesOf} tag=${k.tag} asset=${k.asset} inline=${k.inline} desk=${k.desk} hint=${k.hint} lazy_sites=${k.lazy} precache=${m.precacheOrder.length} cacheVersion=${m.cacheVersion}`);
    lines.push(`§MANIFEST_VERSIONS app=${app} versioned_modules=${m.modules.filter(x => x.sites.some(s => s.v != null)).length} one_version=${m.modules.filter(x => x.v != null).length} disagree=${dis.length}` + (dis.length ? ' files=' + dis.map(x => x.file).join(',') : ''));
    lines.push(`§MANIFEST_UNVERSIONED app=${app} tags_without_v=${a.notes.unversionedTags} external_url_sites=${a.notes.external}`);
    lines.push(`§MANIFEST_INLINE_SITES app=${app} inline_sites=${k.inline} (literals in inline page scripts: bump.js does not see these) partial_literals=${a.notes.partial} non_js_inline_blocks=${a.notes.nonJsInline}`);
    lines.push(`§MANIFEST_MISSING app=${app} targets_not_on_disk=${a.notes.missing.length}` + (a.notes.missing.length ? ' ' + a.notes.missing.join(' | ') : ''));
    lines.push(`§MANIFEST_LAZY_PRECACHE app=${app} lazy_precached=${lazy.filter(x => x.precache).length} lazy_not_precached=${lazy.filter(x => !x.precache).length} boot_not_precached=${boot.filter(x => !x.precache).length} precached_not_referenced=${preFiles.filter(f => !modFiles.has(f)).length} dup_entries=${dup}`);
    if (app === 'erp') lines.push(`§MANIFEST_PLUGINS app=erp precached_mjs=${mjs} on_disk=${mjsDisk} (counted, never read: decision B-4 is open)`);
    lines.push(`§MANIFEST_RESOLVE_DIFF app=${app} loader_literals_resolved_from_the_app_folder=${a.notes.resolveDiff.length}` + (a.notes.resolveDiff.length ? ' ' + a.notes.resolveDiff.join(' | ') : ''));
    a.notes.nonCanonical.forEach(x => lines.push('§MANIFEST_NONCANONICAL ' + x));
    const oc = checkOrder(m); a.order = oc;
    if (MS.hasSource(root, app)) {   // B1: this app's lists are WRITTEN from <app>/modules.json — check the source, its markers, its declared order
      const sc = MS.check(root, app); a.source = sc;
      sc.fails.forEach(f => fails.push(f)); sc.lines.forEach(l => lines.push(l));
      a.order = sc.info.order || { judged: 0, errors: [] };
      const rv = sc.info.review;
      { const c = sc.info.coded, k = sc.info.kept; if (c) lines.push(`§MANIFEST_CODES app=${app} coded_sites=${[...c.values()].reduce((n, x) => n + x, 0)} modules_coded=${c.size} stale=${sc.info.stale} kept: pinned=${k.pin} other_site=${k.external} self=${k.self} not_on_disk=${k.missing} (a code = the first 8 hex of the file's SHA-256; stale = a site whose file changed since the last press)`); }
      lines.push(`§MANIFEST_SOURCE app=${app} file=${MS.sourceFile(app)} files=${sc.info.files} identical=${sc.info.identical}/${sc.info.files} deps_declared=${a.order.judged} order_errors=${a.order.errors.length} unreviewed=${rv ? rv.unreviewed.length : '-'} review_sha=${sc.info.shaOk ? 'same' : 'CHANGED'} hand_deps=${sc.info.hand} unrecorded_uses=${rv ? rv.unrecordedUses.length : '-'} owner_gap=${(sc.info.ownerGap || []).length} witness_gap=${(sc.info.witGap || []).length}`);
    }
    if (MS.hasSource(root, app)) {   // J6-L3: the served worker is generated; two runs must give the same bytes, and the file on disk (gitignored) is reported, never judged
      const g1 = MS.swGenerate(root, app), g2 = MS.swGenerate(root, app), disk = (() => { try { return fs.readFileSync(path.join(root, MS.swServed(app)), 'utf8'); } catch (e) { return null; } })();
      g1.fails.forEach(f => fails.push(f));
      if (!g1.fails.length && (g1.text !== g2.text || g1.version !== g2.version)) fails.push(app + ': two runs of the service-worker generator gave different bytes');
      lines.push(`§MANIFEST_SW app=${app} source=${g1.src} served=${MS.swServed(app)} version=${g1.version} keys=${g1.keys.length} outside=${g1.outside.length} on_disk=${disk == null ? 'missing' : disk === g1.text ? 'fresh' : 'stale'}` + (disk === g1.text ? '' : ' (run: node scripts/gen_manifest.js --sw)'));
    }
    apps.push(a);
  }
  const sites = tot.tag + tot.asset + tot.inline + tot.lazy + tot.desk + tot.hint;
  const unrev = apps.reduce((n, a) => n + (a.source && a.source.info.review ? a.source.info.review.unreviewed.length + (a.source.info.shaOk ? 0 : 1) : 0), 0);
  const verdict = fails.length ? 'FAIL' : (apps.some(a => !a.manifest.modules.length) || unrev ? 'INCONCLUSIVE' : 'PASS');
  const deps = apps.reduce((n, a) => n + a.order.judged, 0);
  lines.push(`§MANIFEST_CHECK apps=${apps.length} files=${tot.files} identical=${tot.identical}/${tot.files} sites=${sites} tag=${tot.tag} asset=${tot.asset} inline=${tot.inline} desk=${tot.desk} hint=${tot.hint} lazy=${tot.lazy} precache=${tot.precache} order_check=${deps ? (apps.some(a => a.order.errors.length) ? 'FAIL' : unrev ? 'INCONCLUSIVE' : 'PASS') : 'NOT-JUDGED'} deps_declared=${deps} unreviewed=${unrev} source=${apps.filter(a => a.source).map(a => a.manifest.app).join(',') || '-'} written=0 verdict=${verdict}`);
  return { apps, lines, fails, verdict, tot };
}

module.exports = { APPS, FROZEN, SCHEMA, buildApp, readSites, sitePlaces, swFrame, regenerate, renderSite, frameText, checkOrder, check };

if (require.main === module) {
  const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const root = path.resolve(opt('--root') || path.join(__dirname, '..'));
  if (argv.includes('--sw')) {
    // J6-L3 (bim-compiler prompts/JASAD_ROADMAP.md §J6-L3; bim-ootb #4243): write <app>/sw.js of every source app (or the apps named) from <app>/sw.src.js, CACHE_VERSION derived.
    //   --ref REF: the files at that commit (read from git, no checkout); --print: write nothing, print the versions. sw.js is gitignored: the deploy job, CI and dev.js run this.
    const ref = opt('--ref'), print = argv.includes('--print'), named = argv.filter(x => APPS.includes(x)), apps = (named.length ? named : APPS).filter(a => MS.hasSource(root, a));
    const io = ref ? MS.gitIo(root, ref) : MS.fsIo(root); let bad = 0, n = 0;
    for (const app of apps) {
      const g = MS.swGenerate(root, app, io);
      g.fails.forEach(f => { bad++; console.log('§MANIFEST_FAIL ' + f); }); if (g.fails.length) continue;
      const p = path.join(root, g.file), cur = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null, write = !print && !ref && cur !== g.text;
      if (write) { fs.writeFileSync(p, g.text); n++; }
      console.log(`§MANIFEST_SW app=${app} source=${g.src} served=${g.file} version=${g.version} keys=${g.keys.length} outside=${g.outside.length}${ref ? ' ref=' + io.sha.slice(0, 12) : ''} ${print || ref ? 'written=N (print)' : write ? 'written=Y' : 'written=N (same bytes)'}`);
    }
    console.log(`§MANIFEST_SW_DONE apps=${apps.length} written=${n} fails=${bad} verdict=${bad ? 'FAIL' : apps.length ? 'PASS' : 'INCONCLUSIVE'}`);
    process.exit(bad || !apps.length ? 1 : 0);
  }
  if (opt('--witnesses')) {
    // B-3 REVISED (#3326; bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §B-3R SPEC): a module's tests are worked out when asked, never stored.
    const f = opt('--witnesses').replace(/^\.\//, ''), apps = opt('--app') ? [opt('--app')] : APPS.filter(a => MS.hasSource(root, a));
    const app = apps.find(a => MS.hasSource(root, a) && JSON.parse(fs.readFileSync(path.join(root, MS.sourceFile(a)), 'utf8')).modules[f]);
    if (!app) { console.log(`§MANIFEST_ERR ${f} is no module of ${apps.map(MS.sourceFile).join(', ') || 'any modules.json'}`); process.exit(1); }
    const w = MS.witnessesOf(root, app, [f]).get(f);
    console.log(`§MANIFEST_WITNESSES app=${app} file=${f} n=${w.length}`); w.forEach(t => console.log('  ' + t));
    process.exit(0);
  }
  if (opt('--adopt')) {
    // B3-OUT: --adopt <app> <file…> brings files outside the app folder into <app>/modules.json, once (see manifest_source.js adopt); it writes the marker pair and the lists, nothing else.
    const app = opt('--adopt'), rest = argv.slice(argv.indexOf('--adopt') + 2), stop = rest.findIndex(x => x.startsWith('--')), files = stop < 0 ? rest : rest.slice(0, stop);
    if (!APPS.includes(app) || !MS.hasSource(root, app)) { console.log(`§MANIFEST_ERR --adopt names ${app}, which has no modules.json`); process.exit(1); }
    const split = k => (opt(k) || '').split(',').map(x => x.trim()).filter(Boolean);
    const r = MS.adopt(root, app, files, { notDeps: split('--not-deps'), asUses: split('--as-uses'), by: opt('--by') || '', on: opt('--on') || '' });
    r.fails.forEach(f => console.log('§MANIFEST_FAIL ' + f)); r.lines.forEach(l => console.log(l));
    if (r.fails.length) { console.log('§MANIFEST_ADOPT written=0 (nothing written: fix the lines above)'); process.exit(1); }
    const w = MS.write(root, app, { manifest: r.m, texts: r.texts, raise: true });
    w.fails.forEach(f => console.log('§MANIFEST_FAIL ' + f)); w.lines.forEach(l => console.log(l));
    if (w.fails.length) { console.log('§MANIFEST_ADOPT written=0 (nothing written: fix the lines above)'); process.exit(1); }
    let n = 0;
    for (const [f, t] of w.out) { const p = path.join(root, f), cur = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; if (cur !== t) { fs.writeFileSync(p, t); n++; console.log('§MANIFEST_WROTE file=' + f); } }
    console.log(`§MANIFEST_ADOPT_DONE app=${app} files=${w.out.size} written=${n}`);
    process.exit(0);
  }
  if (opt('--write') || opt('--init')) {
    // B1: --write <app> regenerates the app's owned files from <app>/modules.json and refreshes its extracted fields (owner,
    //   call-time `uses`); --init <app> creates modules.json ONCE from today's files (deps = the reviewed order-forcing edges).
    const app = opt('--write') || opt('--init'), lines = [];
    let m;
    if (opt('--init')) {
      if (MS.hasSource(root, app)) { console.log(`§MANIFEST_ERR ${MS.sourceFile(app)} exists; --init runs once`); process.exit(1); }
      const split = k => (opt(k) || '').split(',').map(x => x.trim()).filter(Boolean);
      const r = MS.init(root, app, { notDeps: split('--not-deps'), asUses: split('--as-uses'), by: opt('--by') || '', on: opt('--on') || '' });
      r.fails.forEach(f => console.log('§MANIFEST_FAIL ' + f)); r.lines.forEach(l => console.log(l));
      console.log(`§MANIFEST_INIT app=${app} modules=${Object.keys(r.m.modules).length} inline_readers=${Object.keys(r.m.inline).length} deps=${r.counts.deps} notDeps=${r.counts.notDeps} uses=${r.counts.uses} tool_sha=${r.m.depsReview.tool}`);
      if (r.fails.length) process.exit(1);
      m = r.m;
    } else {
      m = JSON.parse(fs.readFileSync(path.join(root, MS.sourceFile(app)), 'utf8'));
      MS.refresh(root, app, m, lines);
    }
    const w = MS.write(root, app, { manifest: m, raise: !opt('--init') });   // B4-HASH: a code that changed in the app's own folder steps CACHE_VERSION once (nothing changed: nothing raised); --init is the one-time switch of an app with no list yet: it keeps the version
    w.fails.forEach(f => console.log('§MANIFEST_FAIL ' + f)); lines.concat(w.lines).forEach(l => console.log(l));
    if (w.fails.length) { console.log('§MANIFEST_WRITE written=0 (nothing written: fix the lines above)'); process.exit(1); }
    let n = 0;
    for (const [f, t] of w.out) { const p = path.join(root, f), cur = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; if (cur !== t) { fs.writeFileSync(p, t); n++; console.log('§MANIFEST_WROTE file=' + f); } }
    console.log(`§MANIFEST_WRITE app=${app} files=${w.out.size} written=${n}`);
    process.exit(0);
  }
  if (!argv.includes('--check')) { console.error('usage: node scripts/gen_manifest.js --check [--root DIR] [--out FILE] | --sw [app…] [--ref REF] [--print] | --write <app> | --witnesses <file> [--app A] | --adopt <app> <file…> [--not-deps a>b,…] [--as-uses a>b,…] [--by WHO --on DATE] | --init <app> [--not-deps a>b,…] [--as-uses a>b,…] [--by WHO --on DATE]'); process.exit(1); }
  const r = check(root);
  r.fails.forEach(f => console.log('§MANIFEST_FAIL ' + f));
  r.lines.forEach(l => console.log(l));
  const oi = argv.indexOf('--out');
  if (oi >= 0) {
    const out = path.resolve(argv[oi + 1]);
    if (!path.relative(root, out).startsWith('..')) { console.log('§MANIFEST_ERR --out must be outside the tree'); process.exit(1); }
    fs.writeFileSync(out, JSON.stringify(r.apps.map(a => a.manifest), null, 1)); console.log('§MANIFEST_OUT file=' + out);
  }
  process.exit(r.verdict === 'PASS' ? 0 : 1);
}
