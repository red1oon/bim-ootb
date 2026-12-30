// SPDX-License-Identifier: MIT
// Code Facts — thin glue between VS Code and the pure modules in lib/.
// Spec: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md §F.4 · issue #2920.
// Rules: plain JS, only the `vscode` API, no npm dependencies, no build step. All logic lives in lib/ (witnessed in node).
// This file holds no knowledge of the codebase: it only reads generated files and the specs.
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');   // §F.31: the memory run is a child node process
const vscode = require('vscode');
const tagIndex = require('./lib/tag_index');
const surface = require('./lib/app_surface_index');
const surfaceRefresh = require('./lib/surface_refresh');
const deployCost = require('./lib/deploy_cost');
const lensIndex = require('./lib/lens_index');
const ship = require('./lib/ship');
const fileContext = require('./lib/file_context');
const appRefs = require('./lib/app_refs');
const buildStamp = require('./lib/build_stamp');
const witnessStub = require('./lib/witness_stub');
const catalogIndex = require('./lib/catalog_index');

const JS = { language: 'javascript' };
const MARKER = path.join('internal', 'APP_SURFACE.md'); // a folder holding this file is the bim-ootb root

/** The bim-ootb root: an open workspace folder first, else the checkout this extension folder sits in. */
function findSourceRoot(context) {
  for (const f of vscode.workspace.workspaceFolders || []) {
    if (fs.existsSync(path.join(f.uri.fsPath, MARKER))) return f.uri.fsPath;
  }
  try {
    const up = path.resolve(fs.realpathSync(context.extensionPath), '..', '..', '..');
    if (fs.existsSync(path.join(up, MARKER))) return up;
  } catch (e) { /* not installed from the repo */ }
  return null;
}

/** The bim-compiler root: the setting, else a sibling folder of bim-ootb. Never a hard-coded home path. */
function findCompilerRoot(sourceRoot) {
  const set = vscode.workspace.getConfiguration('bimDevtools').get('compilerRoot');
  return set ? path.resolve(sourceRoot, set) : path.resolve(sourceRoot, '..', 'bim-compiler');
}

function activate(context) {
  let tags = null; // built on the first hover, dropped when a .js or .md file is saved

  function getTags() {
    if (tags) return tags;
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return null;
    tags = tagIndex.buildIndex([
      { name: 'bim-ootb', dir: sourceRoot },
      { name: 'bim-compiler', dir: findCompilerRoot(sourceRoot) }
    ]);
    return tags;
  }
  const link = (abs, line) => vscode.Uri.file(abs).with({ fragment: 'L' + line }).toString();

  // The APP field index (§F.5): Code Facts keeps its own fresh copy in VS Code's storage folder, made by the repo's own
  // generator. Until that copy exists, or if the generator fails, the committed internal/APP_SURFACE.md is used.
  // Either way the file is re-read only when it changes (one stat per request).
  const storage = context.storageUri || context.globalStorageUri;
  // A generator run costs ~4 s and ~300 MB in a child process (measured 2026-11-13), so it is never run per save:
  // a save only marks the copy dirty, and the next lookup that finds a moved or unknown field starts ONE run.
  let fields = null, fieldsKey = '', refresher = null, refresherRoot = null, freshFile = null, dirty = false;
  function refreshFields() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot || !storage) return Promise.resolve(null);
    if (!refresher || refresherRoot !== sourceRoot) {
      refresher = surfaceRefresh.createRefresher(sourceRoot, path.join(storage.fsPath, 'app_surface'));
      refresherRoot = sourceRoot;
      freshFile = null;
    }
    dirty = false;
    return refresher.refresh().then(r => { freshFile = r.file; return r; }, () => null);
  }
  function getFields() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return null;
    const file = freshFile && refresherRoot === sourceRoot ? freshFile : path.join(sourceRoot, MARKER);
    let key;
    try { key = file + '@' + fs.statSync(file).mtimeMs; } catch (e) { return null; }
    if (!fields || key !== fieldsKey) { fields = surface.loadSurface(sourceRoot, file); fieldsKey = key; }
    return fields;
  }
  const firstRefresh = refreshFields();
  // G13: the generator's site list ties a name per declaration; ask it for this line (it only adds to the text gate)
  function tiedHere(document, position) {
    const index = getFields(), sourceRoot = findSourceRoot(context);
    if (!index || !sourceRoot) return undefined;
    const sites = appRefs.loadSites(index.file), rel = path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/');
    return field => !!appRefs.siteAt(sites, rel, position.line + 1, field);
  }
  function fieldUnderCursor(document, position) {
    const hit = surface.fieldAt(document.lineAt(position.line).text, position.character, document.getText(), tiedHere(document, position));
    if (!hit) return null;
    const index = getFields();
    const res = index ? surface.resolve(index, hit.field) : null;
    if (dirty && (!res || res.kind === 'stale')) refreshFields(); // answers the NEXT lookup; this one stays honest
    return res;
  }

  // slice-1: F12 on the god object's field → where it is written. Phantom, stale or unknown → no jump (never a guess).
  context.subscriptions.push(vscode.languages.registerDefinitionProvider(JS, {
    provideDefinition(document, position) {
      const res = fieldUnderCursor(document, position);
      if (!res || res.kind !== 'definition') return res ? null : adDefinition(document, position);   // JASAD V2: a column that points at a table
      return new vscode.Location(vscode.Uri.file(res.abs), new vscode.Position(res.line - 1, res.column));
    }
  }));
  // Find All References (Shift+F12) on a field of the shared object: every write and read site the repo's own generator
  // recorded, under any of its spellings (§F.19). Sites come with Code Facts' fresh index copy; until that exists there are none.
  context.subscriptions.push(vscode.languages.registerReferenceProvider(JS, {
    provideReferences(document, position, ctx) {
      const hit = surface.fieldAt(document.lineAt(position.line).text, position.character, document.getText(), tiedHere(document, position));
      const index = hit ? getFields() : null;
      const sourceRoot = findSourceRoot(context);
      if (!hit || !index || !sourceRoot) return null;
      const r = appRefs.references(sourceRoot, appRefs.loadSites(index.file), hit.field);
      if (!r.known) { if (!freshFile) refreshFields(); return null; }
      const sites = (ctx && ctx.includeDeclaration === false ? [] : r.writes).concat(r.reads);
      return sites.map(x => new vscode.Location(vscode.Uri.file(x.abs), new vscode.Position(x.line - 1, x.column)));
    }
  }));
  // slice-1: hover → written at · writes · reads, or PHANTOM, or "index stale".
  context.subscriptions.push(vscode.languages.registerHoverProvider(JS, {
    provideHover(document, position) {
      const text = surface.formatHover(fieldUnderCursor(document, position), link);
      return text ? new vscode.Hover(new vscode.MarkdownString(text)) : null;
    }
  }));

  // F-19 (§F.28, W-CODEFACTS-CATALOG): message keys and door verbs. Hover = the key's text and {n} count, or the verb's entry; F12 = its JSON
  // line; warnings in a catalog user. The scanner is the open folder's own common/door/msg_keys.js. Dev-side only.
  let catalogLoad = null, catalogRoot = null;
  function catalogState() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return null;
    if (!catalogLoad || catalogRoot !== sourceRoot) { catalogLoad = catalogIndex.create(sourceRoot); catalogRoot = sourceRoot; }
    return catalogLoad();
  }
  function catalogHit(document, position) {
    const st = catalogState();
    if (!st || !document.uri || !document.uri.fsPath) return null;
    const rel = path.relative(st.root, document.uri.fsPath).split(path.sep).join('/');
    const k = catalogIndex.keyAt(st, document.getText(), rel, position.line + 1, position.character);
    if (k) return { st, hit: k, kind: 'key' };
    const v = catalogIndex.verbAt(st, document.lineAt(position.line).text, position.character);
    return v ? { st, hit: v, kind: 'verb' } : null;
  }
  context.subscriptions.push(vscode.languages.registerHoverProvider(JS, {
    provideHover(document, position) {
      const h = catalogHit(document, position);
      if (!h) return null;
      return new vscode.Hover(new vscode.MarkdownString(h.kind === 'key' ? catalogIndex.formatKey(h.st, h.hit, link) : catalogIndex.formatVerb(h.st, h.hit, link)));
    }
  }));
  context.subscriptions.push(vscode.languages.registerDefinitionProvider(JS, {
    provideDefinition(document, position) {
      const h = catalogHit(document, position);
      const d = h && catalogIndex.definition(h.st, h.hit);
      return d ? new vscode.Location(vscode.Uri.file(d.abs), new vscode.Position(d.line - 1, 0)) : null;
    }
  }));
  const catalogDiag = vscode.languages.createDiagnosticCollection('code-facts-catalog');
  context.subscriptions.push(catalogDiag);
  function judgeCatalog(document) {
    const st = catalogState();
    if (!st || !document || !document.uri || typeof document.getText !== 'function' || document.uri.scheme !== 'file' || !/\.js$/.test(document.uri.fsPath) || !document.uri.fsPath.startsWith(st.root + path.sep)) return null;
    const rel = path.relative(st.root, document.uri.fsPath).split(path.sep).join('/');
    let f;
    try { f = catalogIndex.findings(st, document.getText(), rel); } catch (e) { out.appendLine('§CODEFACTS_CATALOG judge failed ' + rel + ': ' + e.message); return null; }   // a save handler never throws
    if (!f.length) { catalogDiag.delete(document.uri); return f; }
    catalogDiag.set(document.uri, f.map(x => {
      const d = new vscode.Diagnostic(new vscode.Range(x.line - 1, Math.max(0, x.col - 1), x.line - 1, Math.max(0, x.col - 1) + 1),
        (x.kind === 'unknown-key' ? 'Message key ' + x.key + ' is not in ' + catalogIndex.PATHS.messages + ': msg_core throws here when this line runs'
          : x.kind === 'arg-count' ? 'Message key ' + x.key + ': ' + x.detail : 'A message key must be a literal string (W-MSG-CATALOG M3)'),
        vscode.DiagnosticSeverity.Warning);
      d.source = 'Code Facts'; d.code = 'code-facts.' + x.kind;
      return d;
    }));
    return f;
  }
  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(doc => { judgeCatalog(doc); }));
  if (vscode.workspace.onDidOpenTextDocument) context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(doc => { judgeCatalog(doc); }));

  // §F.35 (W-CODEFACTS-CORE-PURE): a core file (Part A, decision A-1) that calls a clock, random numbers or the network itself is underlined on
  // open and on save, before CI's W-CORE-PURE fails the PR. The scanner and the list are the open folder's own scripts/lib/core_pure.js
  // (ONE scanner, shared with the CI witness). No parser in that folder (no node_modules) → no warning and one output line, never a guess.
  const pureDiag = vscode.languages.createDiagnosticCollection('code-facts-core-pure');
  context.subscriptions.push(pureDiag);
  let pureLib = null, pureRoot = null, pureSaid = false;
  function corePure(sourceRoot) {
    if (pureRoot === sourceRoot) return pureLib;
    pureRoot = sourceRoot; pureLib = null;
    try { pureLib = require(path.join(sourceRoot, 'scripts', 'lib', 'core_pure.js')); }
    catch (e) { if (!pureSaid) { pureSaid = true; out.appendLine('§CODEFACTS_CORE_PURE unavailable (' + String(e.message).split('\n')[0] + '): no core-purity warnings in this window'); } }
    return pureLib;
  }
  function judgeCorePure(document) {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot || !document || !document.uri || typeof document.getText !== 'function' || document.uri.scheme !== 'file' || !/\.js$/.test(document.uri.fsPath) || !document.uri.fsPath.startsWith(sourceRoot + path.sep)) return null;
    const lib = corePure(sourceRoot);
    if (!lib) return null;
    const rel = path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/');
    if (!lib.isCore(rel)) { pureDiag.delete(document.uri); return null; }
    let r;
    try { r = lib.scan(document.getText()); } catch (e) { out.appendLine('§CODEFACTS_CORE_PURE judge failed ' + rel + ': ' + e.message); return null; }   // a save handler never throws
    if (!r.parsed || !r.hits.length) { pureDiag.delete(document.uri); return r.parsed ? [] : null; }   // a file that does not parse mid-edit: say nothing
    pureDiag.set(document.uri, r.hits.map(h => {
      const d = new vscode.Diagnostic(new vscode.Range(h.line - 1, h.col, h.endLine - 1, h.endCol),
        'Core file: ' + h.call + ' reads the ' + h.kind + ' itself, so a replay or a test gets a different value. Instead, ' + lib.ADVICE[h.kind] + '. CI fails this PR (W-CORE-PURE).',
        vscode.DiagnosticSeverity.Warning);
      d.source = 'Code Facts'; d.code = 'code-facts.core-pure.' + h.kind;
      return d;
    }));
    return r.hits;
  }
  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(doc => { judgeCorePure(doc); }));
  if (vscode.workspace.onDidOpenTextDocument) context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(doc => { judgeCorePure(doc); }));

  // slice-2: hover on a §TAG → its spec places and the code that prints it.
  context.subscriptions.push(vscode.languages.registerHoverProvider(JS, {
    provideHover(document, position) {
      const tag = tagIndex.tagAt(document.lineAt(position.line).text, position.character);
      if (!tag) return null;
      const index = getTags();
      if (!index) return null;
      const last = lastValueLine(document, position.line, tag);
      // the value (or the reason there is none) goes right under the tag's name: below a long list of spec places it sat
      // under the fold of the hover and had to be scrolled to (#2980)
      const body = tagIndex.formatHover(tagIndex.lookup(index, tag), link);
      const cut = body.indexOf('\n');
      return new vscode.Hover(new vscode.MarkdownString(!last ? body : cut < 0 ? body + '\n\n' + last : body.slice(0, cut) + '\n\n' + last + body.slice(cut)));
    }
  }));

  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(doc => {
    if (/\.(js|md)$/.test(doc.fileName)) tags = null;
    if (/\.(js|mjs|html)$/.test(doc.fileName)) dirty = true;
  }));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.rebuildIndexes', () => {
    tags = null;
    fields = null;
    refreshFields();
    const index = getTags();
    vscode.window.showInformationMessage(index
      ? 'Code Facts: ' + index.spec.tags.size + ' §TAGs in ' + index.spec.files + ' spec files'
      : 'Code Facts: bim-ootb root not found (no ' + MARKER + ' in the open folders)');
  }));

  // ── Cost if deployed (§F.12a): start-up and offline-cache bytes of the working tree vs a git ref. Raw bytes, no browser. ──
  const out = vscode.window.createOutputChannel('Code Facts');
  context.subscriptions.push(out);
  // ── Is this installed copy older than the source in the open folder? (§F.25, W-CODEFACTS-STAMP). Quiet unless stale. ──
  try {
    const st = buildStamp.compare(context.extensionPath, findSourceRoot(context));
    out.appendLine('§CODEFACTS_STAMP state=' + st.state + ' built=' + String(st.built || '').slice(0, 12) + ' source=' + String(st.source || '').slice(0, 12) + (st.reason ? ' reason=' + st.reason : ''));
    if (st.state === 'stale') vscode.window.showWarningMessage('Code Facts is older than ' + buildStamp.SOURCE.split(path.sep).join('/') + ' in this folder: run node devtools/vscode/pack.js --install, then reload the window.');
  } catch (e) { out.appendLine('§CODEFACTS_STAMP state=unknown reason=' + e.message); }
  let costNow = null, costAt = 0;
  function measureNow() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return null;
    if (!costNow || Date.now() - costAt > 30000) { costNow = deployCost.measure(sourceRoot, deployCost.fsReader(sourceRoot)); costAt = Date.now(); }
    return costNow;
  }
  function costIfDeployed() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return ['Code Facts: bim-ootb root not found'];
    const ref = vscode.workspace.getConfiguration('bimDevtools').get('costBaseRef') || 'origin/main';
    const lines = [];
    try {
      costNow = null;
      const now = measureNow();
      if (!now.parser) return ['\u00a7DEPLOY_COST verdict=INCONCLUSIVE reason="no JavaScript parser found (scripts/lib/find_ts.js)"'];
      for (const r of deployCost.compare(now, deployCost.measure(sourceRoot, deployCost.gitReader(sourceRoot, ref)))) {
        lines.push(deployCost.formatRow(r, ref));
        for (const f of r.newBoot) lines.push('    new at start-up: ' + f);
        for (const f of r.movedToBoot) lines.push('    moved from offline-cache-only to start-up: ' + f);
      }
      lines.push('  raw bytes, not minified; start-up = all pages of the app together; no budget is applied (first version)');
    } catch (e) { lines.push('\u00a7DEPLOY_COST verdict=INCONCLUSIVE reason=' + JSON.stringify(String(e.message).split('\n')[0])); }
    return lines;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.costIfDeployed', () => {
    const lines = costIfDeployed();
    lines.forEach(l => out.appendLine(l));
    out.show(true);
    return lines;
  }));
  // ── Memory of the three pages (§F.31; owner F-20 code only, F-21 button only, F-22 Code Facts panel + PR body). A headless browser runs only when
  // this command is pressed, in a child node process (lib/heap_impact.js), so VS Code never waits on it. The status-bar item and the save
  // listener that marks the result stale are created on the first run, never at activation.
  let heapItem = null, heapRunning = false;
  function heapImpact() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return Promise.resolve(say(['Code Facts: bim-ootb root not found']));
    if (heapRunning) return Promise.resolve(say(['§HEAP_IMPACT busy=Y (a run is in progress)']));
    heapRunning = true;
    const cfg = vscode.workspace.getConfiguration('bimDevtools');
    const pages = cfg.get('heapPages');
    const args = [path.join(__dirname, 'lib', 'heap_impact.js'), sourceRoot, baseRef()].concat(Array.isArray(pages) && pages.length ? ['--pages', pages.join(',')] : []);
    const lines = [];
    out.show(true);
    return new Promise(resolve => {
      const child = cp.spawn(process.execPath, args, { cwd: sourceRoot, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }) });
      let buf = '';
      const take = d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l) { lines.push(l); out.appendLine(l); } } };
      child.stdout.on('data', take); child.stderr.on('data', take);
      child.on('close', () => {
        heapRunning = false;
        if (buf) { lines.push(buf); out.appendLine(buf); }
        const text = heapStatusText(lines);
        if (text) {
          if (!heapItem) {
            heapItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 89);
            heapItem.command = 'codeFacts.heapImpact';
            context.subscriptions.push(heapItem);
            context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(doc => {
              if (heapItem && doc.uri.fsPath.startsWith(sourceRoot + path.sep) && !/\(stale\)$/.test(heapItem.text)) heapItem.text += ' (stale)';
            }));
          }
          heapItem.text = '$(pulse) ' + text;
          heapItem.tooltip = 'Code Facts: JS heap of each page after boot, working tree vs ' + baseRef() + ' (median of 3 headless runs). Click to measure again.';
          heapItem.show();
        }
        resolve(lines);
      });
    });
  }
  // the status line from the § lines the child printed (the same text lib/heap_impact.js statusText() gives)
  function heapStatusText(lines) {
    const work = {}, delta = {};
    for (const l of lines) {
      let m = l.match(/^§HEAP_IMPACT page=(\S+) tree=work jsMB=(\S+)/); if (m) work[m[1]] = m[2];
      m = l.match(/^§HEAP_IMPACT_DELTA page=(\S+) jsMB=(\S+) .* verdict=(GREW|SHRANK)$/); if (m) delta[m[1]] = m[2];
    }
    const pages = Object.keys(work);
    return pages.length ? 'MB ' + pages.map(p => p.split('/')[0].charAt(0).toUpperCase() + ' ' + work[p] + (delta[p] ? ' (' + delta[p] + ')' : '')).join(' · ') : null;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.heapImpact', heapImpact));
  // Context for this file (§F.16, F-3 (a)): what the indexes say about the open file, as markdown, for whatever assistant the
  // developer chose. Opened beside the code and copied. Code Facts calls no model: the developer pastes it where they like.
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.contextForFile', async () => {
    const sourceRoot = findSourceRoot(context);
    const editor = vscode.window.activeTextEditor;
    if (!sourceRoot || !editor || !editor.document.uri.fsPath.startsWith(sourceRoot + path.sep)) {
      vscode.window.showInformationMessage('Code Facts: open a file of the bim-ootb folder first');
      return null;
    }
    const rel = path.relative(sourceRoot, editor.document.uri.fsPath).split(path.sep).join('/');
    const st = await dictLoad(false), related = st && st.ok ? require(path.join(sourceRoot, 'devtools', 'code-facts', 'about.js')).related(st.Query, rel) : null;   // JASAD T0
    const r = fileContext.build(sourceRoot, rel, { fields: getFields(), tagIndex: getTags(), costNow: measureNow(), extraLogDirs: extraLogDirs(), dict: st, related });
    try {
      await vscode.env.clipboard.writeText(r.text);
      const doc = await vscode.workspace.openTextDocument({ content: r.text, language: 'markdown' });
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside, preview: true, preserveFocus: true });
      vscode.window.showInformationMessage('Code Facts: context for ' + rel + ' copied');
    } catch (e) { out.appendLine(r.text); out.show(true); }
    return r.text;
  }));
  // New witness for this file (§F.26, W-CODEFACTS-NEWWIT): the ONE `witness` snippet, pre-filled with FACTS only (header spec, § tags with
  // their last values, APP fields written). The claim, population and red control stay empty, so it FAILs until a person fills them.
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.newWitnessForFile', async () => {
    const sourceRoot = findSourceRoot(context);
    const editor = vscode.window.activeTextEditor;
    if (!sourceRoot || !editor || !editor.document.uri.fsPath.startsWith(sourceRoot + path.sep)) {
      vscode.window.showInformationMessage('Code Facts: open a file of the bim-ootb folder first');
      return null;
    }
    const rel = path.relative(sourceRoot, editor.document.uri.fsPath).split(path.sep).join('/');
    const ctx = fileContext.build(sourceRoot, rel, { fields: getFields(), tagIndex: getTags(), costNow: measureNow(), extraLogDirs: extraLogDirs() });
    const r = witnessStub.make(sourceRoot, rel, ctx.facts);
    if (r.refused) { vscode.window.showInformationMessage('Code Facts: no witness made: ' + r.refused); return null; }
    const abs = path.join(sourceRoot, r.path);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, r.text, { flag: 'wx' });   // wx: never overwrite (make() already picked a free name)
    out.appendLine('§CODEFACTS_NEWWIT file=' + rel + ' witness=' + r.path + ' spec=' + (r.spec ? 'Y' : 'N') + ' tags=' + r.tags.length);
    try { const doc = await vscode.workspace.openTextDocument(abs); await vscode.window.showTextDocument(doc); } catch (e) { out.appendLine('open failed: ' + e.message); }
    return r.path;
  }));
  // Status bar: how the open file reaches a user. "start-up" = every user pays for it when the page opens.
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 90);
  context.subscriptions.push(status);
  function statusText(document) {
    const sourceRoot = findSourceRoot(context);
    if (!document || !sourceRoot || !document.uri.fsPath.startsWith(sourceRoot + path.sep)) return null;
    let m; try { m = measureNow(); } catch (e) { return null; }
    if (!m || !m.parser) return null;
    const rel = path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/');
    const cls = deployCost.fileClass(m, rel);
    return cls.length ? cls.map(c => c.app + ': ' + c.how + ' \u00b7 ' + deployCost.kb(c.bytes)).join('  |  ') : 'not loaded at start';
  }
  function showStatus(editor) {
    const t = editor ? statusText(editor.document) : null;
    if (t) { status.text = '$(package) ' + t; status.tooltip = 'Code Facts: how this file reaches a user (raw bytes). Command: Cost if deployed'; status.command = 'codeFacts.costIfDeployed'; status.show(); } else status.hide();
  }
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(showStatus));
  showStatus(vscode.window.activeTextEditor);

  // ── Values beside the code (§F.12b): above a line that prints a §TAG, the last value a STAMPED log holds for it, shown
  //    only when the printing file is unchanged since that log's commit. Logs are re-read only when one of them changes. ──
  let logScan = null, logScanKey = '';
  const proofCache = new Map();
  function extraLogDirs() {
    const set = vscode.workspace.getConfiguration('bimDevtools').get('extraLogDirs');
    return Array.isArray(set) ? set : lensIndex.DEFAULT_EXTRA;
  }
  // The checkout's own logs/ is re-read when one of its files changes; the extra folders (hundreds of files, outside the
  // repo) are re-listed at most every 15 s.
  let logScanAt = 0;
  function scanLogs(sourceRoot) {
    const dir = path.join(sourceRoot, 'logs');
    let key = '';
    try { key = fs.readdirSync(dir).filter(n => n.endsWith('.log')).map(n => n + ':' + fs.statSync(path.join(dir, n)).mtimeMs).join('|'); } catch (e) { key = ''; }
    const extra = extraLogDirs();
    key += '\u0000' + extra.join('|');
    if (!logScan || key !== logScanKey || Date.now() - logScanAt > 15000) {
      logScan = lensIndex.scanLogs(lensIndex.logDirs(sourceRoot, extra)); logScanKey = key; logScanAt = Date.now(); proofCache.clear();
    }
    return logScan;
  }
  function lenses(document) {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot || !document.uri.fsPath.startsWith(sourceRoot + path.sep)) return { shown: [], hidden: [] };
    const scan = scanLogs(sourceRoot);
    if (!scan.logs.length) return { shown: [], hidden: [] };
    const rel = path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/');
    return lensIndex.lensesFor(sourceRoot, rel, document.getText(), scan, proofCache);
  }
  // §F.15 step 2: on a line that PRINTS the tag, the hover also says the last provable value, or names why there is none
  // (the grey line above stays silent in that case; the hover is where the reason is asked for). Other lines: nothing added.
  function lastValueLine(document, line, tag) {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot || !document.uri || !document.uri.fsPath.startsWith(sourceRoot + path.sep)) return null;
    const rel = path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/');
    const e = lensIndex.explain(sourceRoot, rel, document.getText(), scanLogs(sourceRoot), proofCache).find(x => x.line === line && x.tag === tag);
    return e ? lensIndex.hoverLine(e) : null;
  }
  // JASAD R7: above the file's first named function, how many witnesses PROVE this file and the day of the last recorded PASS (devtools/code-facts/run_witnesses.js
  //   proofOf). One lens a file, as the proof is by file; none when nothing proves it, or while no dictionary is loaded.
  function proofLens(document) {
    const st = dictState; if (!st || !st.ok || !document.uri || !document.uri.fsPath.startsWith(st.root + path.sep)) return [];
    try {
      const rel = path.relative(st.root, document.uri.fsPath).split(path.sep).join('/'), RW = require(path.join(st.root, 'devtools', 'code-facts', 'run_witnesses.js')), p = RW.proofOf(st.Query, rel); if (!p.proves) return [];
      const fn = new st.Query('CF_Function', 'CF_Module.Name=?').addJoinClause('JOIN CF_Module ON CF_Module.CF_Module_ID=CF_Function.CF_Module_ID').setParameters(rel).setSelectColumns('Name', 'Line').setOrderBy('CF_Function.Line').first(), at = fn ? fn.Line - 1 : 0;
      return [new vscode.CodeLens(new vscode.Range(at, 0, at, 0), { title: RW.lensTitle(p), tooltip: 'From the PROVES: lines of the witnesses and their last recorded runs on this machine' + (p.names ? '; ' + p.names + ' more only name the file' : '') + '. Click: the impact of the first function.', command: 'codeFacts.impactHere', arguments: [rel, at + 1] })];
    } catch (e) { return []; }
  }
  // JASAD T1: above a function tagged @answers, the fact, how many others produce it and its owner (devtools/code-facts/facts.js); Enter lists them, each a jump.
  function answersLens(document) {
    const st = dictState; if (!st || !st.ok || !document.uri || !document.uri.fsPath.startsWith(st.root + path.sep)) return [];
    try {
      const rel = path.relative(st.root, document.uri.fsPath).split(path.sep).join('/'), F = require(path.join(st.root, 'devtools', 'code-facts', 'facts.js')); if (!F.has(st.Query)) return [];
      return F.lensFor(st.Query, rel).filter(l => l.line <= document.lineCount && document.lineAt(l.line - 1).text.includes(l.fn.split('.').pop()))   // the text moved since the dictionary was built: no lens on a wrong line
        .map(l => new vscode.CodeLens(new vscode.Range(l.line - 1, 0, l.line - 1, 0), { title: l.title, tooltip: l.tooltip, command: 'codeFacts.askSaved', arguments: ['answers', [l.fact]] }));
    } catch (e) { return []; }
  }
  const lensChanged = new vscode.EventEmitter();
  context.subscriptions.push(lensChanged);
  context.subscriptions.push(vscode.languages.registerCodeLensProvider(JS, {
    onDidChangeCodeLenses: lensChanged.event,
    provideCodeLenses(document) {
      return proofLens(document).concat(answersLens(document)).concat(lenses(document).shown.map(l => new vscode.CodeLens(new vscode.Range(l.line, 0, l.line, 0),
        { title: lensIndex.title(l), tooltip: 'From ' + l.logName + ' line ' + l.logLine + ', made at commit ' + l.commit + '. This file is unchanged since.', command: 'codeFacts.openLogLine', arguments: [l.log, l.logLine] })));
    }
  }));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.openLogLine', async (file, line) => {
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
    const ed = await vscode.window.showTextDocument(doc);
    const pos = new vscode.Position(Math.max(0, (line || 1) - 1), 0);
    ed.selection = new vscode.Selection(pos, pos);
    ed.revealRange(new vscode.Range(pos, pos));
  }));
  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(() => { proofCache.clear(); lensChanged.fire(); }));

  // ── Run and ship (§F.12c), first version: Run local · Check · Fetch back. Each step prints § lines to the output and stops at
  //    the first failure. Nothing here commits, pushes, merges or deploys. Fetch back is the one step that uses the network. ──
  const say = lines => { lines.forEach(l => out.appendLine(l)); out.show(true); return lines; };
  const baseRef = () => vscode.workspace.getConfiguration('bimDevtools').get('costBaseRef') || 'origin/main';
  async function shipRunLocal() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return say(['Code Facts: bim-ootb root not found']);
    let started = 'no task named "Serve repo…" in this workspace';
    try {
      const task = (await vscode.tasks.fetchTasks()).find(t => /^Serve repo/.test(t.name));
      if (task) { await vscode.tasks.executeTask(task); started = 'started the task "' + task.name + '"'; }
    } catch (e) { started = 'could not start the serve task: ' + e.message; }
    return say(['\u00a7SHIP_RUN ' + started].concat(ship.runLocalLines(sourceRoot, 8000)));
  }
  function shipCheck() {
    const sourceRoot = findSourceRoot(context);
    return say(sourceRoot ? ship.check(sourceRoot, baseRef()).lines : ['Code Facts: bim-ootb root not found']);
  }
  async function shipFetchBack() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return say(['Code Facts: bim-ootb root not found']);
    const site = vscode.workspace.getConfiguration('bimDevtools').get('liveSite') || undefined;
    return say((await ship.fetchBack(sourceRoot, { base: baseRef(), site })).lines);
  }
  // ── One-click cache bump (decision F-6, #2986; R9d, #4313): a saved file that a page or loader still names with its old `?v=` code gets ONE warning on its
  //    first line, in the words of `gen_manifest.js --check` (lib/ship.js needsBump asks that check's own rule). The quick fix runs the repo's own
  //    scripts/bump.js. Nothing is ever written without that click. ──
  const BUMP_CODE = 'code-facts.bump';
  const bumpDiag = vscode.languages.createDiagnosticCollection('code-facts-bump');
  context.subscriptions.push(bumpDiag);
  function relIn(document) {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot || !document || !document.uri || document.uri.scheme !== 'file' || !document.uri.fsPath.startsWith(sourceRoot + path.sep)) return null;
    return { sourceRoot, rel: path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/') };
  }
  function judgeBump(document) {
    const at = relIn(document);
    if (!at) return null;
    let need = null;
    try { costNow = null; need = ship.needsBump(at.sourceRoot, at.rel); } catch (e) { need = null; }
    if (!need) { bumpDiag.delete(document.uri); return null; }
    const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1),
      need.lines.join('\n'), vscode.DiagnosticSeverity.Warning);
    d.source = 'Code Facts'; d.code = BUMP_CODE;
    bumpDiag.set(document.uri, [d]);
    return need;
  }
  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(doc => {
    judgeBump(doc);
    const sr = findSourceRoot(context);   // §F.34: an edit after the check makes the result stale (it is keyed on the exact tree)
    if (sr && doc && doc.uri && doc.uri.fsPath.startsWith(sr + path.sep) && (bumpState === 'ready' || bumpState === 'failed')) bumpShow('idle', '$(circle-outline) Bump', 'Code Facts: changed since the check. ' + IDLE_TIP);
  }));
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(ed => { if (ed) judgeBump(ed.document); }));
  async function bumpThisFile(rel, write) {
    const sourceRoot = findSourceRoot(context);
    const ed = vscode.window.activeTextEditor;
    const at = rel ? { sourceRoot, rel } : (ed ? relIn(ed.document) : null);
    if (!at || !at.sourceRoot) return say(['Code Facts: open a file of the bim-ootb folder first']);
    if (bumpGateRoots().some(a => at.rel.startsWith(a))) {   // §F.34: a gated (ERP) bump runs minutes; ship.bump's spawnSync (60 s) froze VS Code and failed
      out.appendLine('§BUMP_BUTTON from=quickfix file=' + at.rel + ' (gated: the checks run in the background, then press Bump ✓ to write)');
      return bumpButton();
    }
    if (write === undefined) {                       // from the palette: show the dry run, then ask once
      const dry = ship.bump(at.sourceRoot, at.rel, false);
      say(dry.lines);
      if (!dry.ok) return dry.lines;
      const pick = await vscode.window.showInformationMessage('Code Facts: apply this bump for ' + at.rel + '? (the lines are in the Code Facts output)', 'Apply');
      if (pick !== 'Apply') return dry.lines;
      write = true;
    }
    const r = ship.bump(at.sourceRoot, at.rel, !!write);
    say(r.lines);
    if (write) for (const e of vscode.window.visibleTextEditors) judgeBump(e.document);
    return r.lines;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.bumpThisFile', bumpThisFile));
  // ── The Bump button (§F.34, decision F-24): the author presses it when the feature is complete. One background check (scripts/bump.js
  //    --changed --check: the parity bridge + the changed files' own witnesses, async spawn, never spawnSync) of every changed file of the branch;
  //    solid when it passes, a second press writes (the same tree reuses the stored result). A save puts it back to idle. Text only, no timer.
  const bumpBtn = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  bumpBtn.command = 'codeFacts.bumpButton';
  context.subscriptions.push(bumpBtn);
  let bumpState = 'idle', bumpChild = null;
  const IDLE_TIP = 'Code Facts: press when the feature is complete. Checks every changed file of this branch in the background (legacy parity + each file\'s own witnesses); press again when it shows ✓ to write the cache bump.';
  function bumpShow(state, text, tip) { bumpState = state; bumpBtn.text = text; bumpBtn.tooltip = tip; bumpBtn.show(); }
  bumpShow('idle', '$(circle-outline) Bump', IDLE_TIP);
  function bumpRun(args, onLine) {
    const sourceRoot = findSourceRoot(context);
    return new Promise(resolve => {
      const child = bumpChild = cp.spawn(process.execPath, [path.join(sourceRoot, 'scripts', 'bump.js'), '--changed', ...args, '--root', sourceRoot],
        { cwd: sourceRoot, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }) });
      const lines = []; let buf = '';
      const take = d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l) { lines.push(l); out.appendLine(l); if (onLine) onLine(l); } } };
      child.stdout.on('data', take); child.stderr.on('data', take);
      child.on('close', code => { bumpChild = null; if (buf) { lines.push(buf); out.appendLine(buf); } resolve({ code, lines }); });
    });
  }
  async function bumpButton() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return say(['Code Facts: bim-ootb root not found']);
    if (bumpChild) { out.show(true); return ['§BUMP_BUTTON busy=Y state=' + bumpState]; }
    if (bumpState === 'ready') {
      bumpShow('writing', '$(sync~spin) Bump: writing', 'Code Facts: writing the cache bump (the checks already passed for this tree)');
      const r = await bumpRun(['--write']);
      bumpShow('idle', '$(circle-outline) Bump', IDLE_TIP);
      for (const e of vscode.window.visibleTextEditors || []) judgeBump(e.document);
      out.appendLine('§BUMP_BUTTON step=write exit=' + r.code);
      return r.lines;
    }
    out.show(true);
    let plan = 0, done = 0, phase = 'bridge';
    bumpShow('checking', '$(sync~spin) Bump: checking', 'Code Facts: checking in the background; you can keep working');
    const r = await bumpRun(['--check'], l => {
      let m;
      if ((m = /^§BUMP_PARITY_PLAN witnesses=(\d+)/.exec(l))) { phase = 'bridge'; plan = +m[1]; done = 0; }
      else if ((m = /^§BUMP_TOUCH_PLAN witnesses=(\d+)/.exec(l))) { phase = 'witnesses'; plan = +m[1]; done = 0; }
      else if (/^§BUMP_(PARITY|TOUCH)_RUN /.test(l)) done++;
      else return;
      bumpBtn.text = '$(sync~spin) Bump: ' + phase + ' ' + done + '/' + plan;
    });
    const touch = r.lines.find(l => l.startsWith('§BUMP_TOUCH ')) || '', parity = r.lines.find(l => l.startsWith('§BUMP_PARITY ')) || '';
    if (r.code === 0 && r.lines.some(l => l.startsWith('§BUMP_CHECK verdict=PASS'))) {
      const unrun = (/unrun=\[([^\]]*)\]/.exec(touch) || [])[1];
      bumpShow('ready', '$(pass-filled) Bump ✓', 'Code Facts: the checks passed for this tree' + (unrun ? ' (not reached in the 10-min budget: ' + unrun + ')' : '') + '. Press to write the cache bump.');
    } else if (r.code === 0) bumpShow('idle', '$(circle-outline) Bump', 'Code Facts: nothing to bump (no changed file is loaded by a page). ' + IDLE_TIP);
    else {
      const nf = (/new_fail=\[([^\],]+)/.exec(touch) || /new=\[([^\],]+)/.exec(parity) || [])[1] || (/verdict=(\w+)/.exec(touch || parity) || [])[1] || ('exit ' + r.code);
      bumpShow('failed', '$(error) Bump ✗ ' + nf, 'Code Facts: the check did not pass (' + nf + '). The lines are in the Code Facts output. Fix it, then press again.');
    }
    out.appendLine('§BUMP_BUTTON step=check exit=' + r.code + ' state=' + bumpState);
    return r.lines;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.bumpButton', bumpButton));
  const bumpGateRoots = () => { try { return JSON.parse(fs.readFileSync(path.join(findSourceRoot(context), 'scripts', 'bump_parity.json'), 'utf8')).applies_to || ['erp/']; } catch (e) { return ['erp/']; } };
  context.subscriptions.push(vscode.languages.registerCodeActionsProvider({ scheme: 'file' }, {
    provideCodeActions(document, range, ctx) {
      const mine = ((ctx && ctx.diagnostics) || []).filter(d => d.code === BUMP_CODE);
      const at = mine.length ? relIn(document) : null;
      if (!at) return [];
      const act = (title, write, preferred) => {
        const a = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
        a.diagnostics = mine; a.isPreferred = !!preferred;
        a.command = { command: 'codeFacts.bumpThisFile', title, arguments: [at.rel, write] };
        return a;
      };
      return [act('Write the new version code of this file (scripts/bump.js --write)', true, true), act('Show what the bump would change (dry run)', false, false)];
    }
  }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.shipRunLocal', shipRunLocal));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.shipCheck', shipCheck));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.shipFetchBack', shipFetchBack));
  // §F.29 (#3105): publish main with this machine's own gh login. Asks first; nothing runs without the Deploy click.
  async function shipDeploy() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return say(['Code Facts: bim-ootb root not found']);
    const pick = await vscode.window.showInformationMessage('Code Facts: deploy main to the live site now? (GitHub Pages, with your gh login on this machine)', 'Deploy');
    if (pick !== 'Deploy') return say(['\u00a7SHIP_DEPLOY started=N why=not confirmed']);
    return say(ship.deployMain(sourceRoot).lines);
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.shipDeploy', shipDeploy));
  const STEPS = [
    ['1 · Run local', 'serve the repo, show each app\'s URL and version on disk', 'codeFacts.shipRunLocal'],
    ['2 · Check', 'syntax, precache audit, cache-version bump', 'codeFacts.shipCheck'],
    ['3 · Cost if deployed', 'start-up and offline-cache bytes vs main', 'codeFacts.costIfDeployed'],
    ['3m · Memory of the three pages', 'JS heap after boot, viewer / ERP / Modeller, vs main (headless, runs only when pressed)', 'codeFacts.heapImpact'],
    ['4 · Fetch back', 'is the live site on main? (uses the network)', 'codeFacts.shipFetchBack'],
    ['5 · Deploy main now', 'publish main to the live site with your gh login (asks first)', 'codeFacts.shipDeploy']
  ];
  context.subscriptions.push(vscode.window.registerTreeDataProvider('codeFactsRunShip', {
    getChildren(el) { return el ? [] : STEPS; },
    getTreeItem(s) {
      const item = new vscode.TreeItem(s[0]);
      item.description = s[1]; item.tooltip = s[1]; item.command = { command: s[2], title: s[0] };
      return item;
    }
  }));

  // ── PART G, G7 (W-CODEFACTS-DICT): the Code Dictionary where the code is read. On a table name inside SQL: a hover (who writes it, who reads it) and
  //    Find All References (every reading and writing place). Commands: ask a saved question, who touches this table, build the dictionary. The dictionary is the SAME
  //    generated file the terminal asks (`code-facts dict` / `q`), read through the same Query class and the same saved questions: lib/code_dict.js. Read-only.
  const codeDict = require('./lib/code_dict');
  let dictState = null, dictLoading = null, dictRoot = null;
  function dictLoad(force) {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) return Promise.resolve(null);
    if (dictLoading && !force && dictRoot === sourceRoot) return dictLoading;
    dictRoot = sourceRoot;
    dictLoading = codeDict.open(sourceRoot).then(st => { if (dictState && dictState.ok && dictState.close) { try { dictState.close(); } catch (e) { /* already closed */ } } dictState = st; return st; }, e => { dictState = { ok: false, file: codeDict.dictFile(sourceRoot), why: String(e && e.message) }; return dictState; });
    return dictLoading;
  }
  dictLoad(false);
  const dictTableAt = (document, position) => (dictState && dictState.ok ? codeDict.tableAt(dictState, document.lineAt(position.line).text, position.character) : null);
  // JASAD V2 (bim-compiler prompts/JASAD_ROADMAP.md letter V): the Application Dictionary where the SQL is written. ONE lib, devtools/code-facts/ad_editor.js:
  //   the parser says which column / table stands under the cursor; `code-facts ad …` in a child process says what it is (the kernel cannot start inside the
  //   add-on), kept per (table, column) until the window is reloaded. codeFacts.adDatabase = a saved tenant file instead of the app's own dictionary.
  let adKept = null, adKeptFor = null;
  const adLib = root => require(path.join(root, 'devtools', 'code-facts', 'ad_editor.js'));
  const adHolds = lib => (dictState && dictState.ok ? lib.holdsOf(dictState.Query) : () => null);
  function adProvider(root) {
    const cfg = vscode.workspace.getConfiguration ? vscode.workspace.getConfiguration('codeFacts') : null, ad = String((cfg && cfg.get('adDatabase')) || process.env.CODE_FACTS_AD || '');
    if (adKeptFor !== root + '|' + ad) { if (adKept) adKept.dispose(); adKeptFor = root + '|' + ad; adKept = adLib(root).child(root, ad || null); }
    return adKept;
  }
  context.subscriptions.push({ dispose: () => { if (adKept) adKept.dispose(); } });   // no child outlives the window
  /** The SQL place under the cursor, or null (not SQL, no file of this folder, or a folder without the lib). No child process is started here. */
  function adSpot(document, position) {
    const root = findSourceRoot(context);
    if (!root || !document.getText || !document.uri || !String(document.uri.fsPath || '').startsWith(root + path.sep) || !fs.existsSync(path.join(root, 'devtools', 'code-facts', 'ad_editor.js'))) return null;
    const text = document.getText(), L = text.split('\n'); let off = 0; for (let i = 0; i < position.line; i++) off += L[i].length + 1; off += position.character;
    const lib = adLib(root), sp = lib.spot(text, off, adHolds(lib), 'at');
    return sp ? { root, lib, sp } : null;
  }
  function adDefinition(document, position) {
    const at = adSpot(document, position); if (!at || at.sp.kind !== 'column') return null;
    return adProvider(at.root).column(at.sp.table, at.sp.column).then(a => { const to = a.rows && a.rows.find(r => r.Kind === 'points at'); if (a.error) vscode.window.showInformationMessage('Code Facts: ' + a.error);
      return to ? new vscode.Location(vscode.Uri.parse('code-facts-ad:/' + to.Name), new vscode.Position(0, 0)) : null; });
  }
  if (vscode.workspace.registerTextDocumentContentProvider) context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider('code-facts-ad', {
    provideTextDocumentContent(uri) { const root = findSourceRoot(context), table = String(uri.path).replace(/^\//, ''); return root ? adProvider(root).table(table).then(a => adLib(root).columnsText(table, a)) : ''; } }));
  context.subscriptions.push(vscode.languages.registerHoverProvider(JS, {
    provideHover(document, position) {
      const t = dictTableAt(document, position), code = t ? codeDict.hover(dictState, t, link) : null, plain = () => (code ? new vscode.Hover(new vscode.MarkdownString(code)) : null);
      const at = adSpot(document, position);   // JASAD V2: a column says what the dictionary says of it; a table's hover gains the windows that show it
      if (!at) return plain();
      const md = at.lib.hover(at.sp, adProvider(at.root), (f, line) => link(path.join(at.root, f), line), adHolds(at.lib), !!code);   // never waits for a kernel start
      return md == null ? plain() : new vscode.Hover(new vscode.MarkdownString(code && at.sp.kind === 'table' ? code + '\n\n' + md : md));
    }
  }));
  context.subscriptions.push(vscode.languages.registerReferenceProvider(JS, {
    provideReferences(document, position) { const t = dictTableAt(document, position); if (!t) return null;
      return codeDict.references(dictState, t.Name).map(x => new vscode.Location(vscode.Uri.file(x.abs), new vscode.Position(x.line - 1, x.column))); }
  }));
  // JASAD I1: completions from the dictionary (devtools/code-facts/complete.js, the SAME lib as `code-facts complete`): tables / columns in SQL, the shared
  //   object's fields, § tags, a module's members. Only where the tokenizer says the cursor stands in such a place; nothing in a comment or a plain string.
  //   codeFacts.assist = off turns it off. completeAt(document, position) -> the lib's result (the witness calls it).
  const completeAt = (document, position) => { if (!dictState || !dictState.ok) return { rows: [], why: 'no dictionary' };
    const file = path.relative(dictState.root, document.uri.fsPath).split(path.sep).join('/'); if (file.startsWith('..')) return { rows: [], why: 'not in this folder' };
    const text = document.getText(), L = text.split('\n'); let off = 0; for (let i = 0; i < position.line; i++) off += L[i].length + 1; off += position.character;
    return require(path.join(dictState.root, 'devtools', 'code-facts', 'complete.js')).complete({ root: dictState.root, file, text, offset: off, Q: dictState.Query }); };
  if (vscode.languages.registerCompletionItemProvider) context.subscriptions.push(vscode.languages.registerCompletionItemProvider(JS, {
    provideCompletionItems(document, position) {
      const mode = vscode.workspace.getConfiguration ? String(vscode.workspace.getConfiguration('codeFacts').get('assist') || 'on') : 'on'; if (mode === 'off') return [];
      const r = completeAt(document, position), KIND = { table: 'Struct', column: 'Field', field: 'Property', tag: 'Constant', member: 'Method', value: 'EnumMember' };
      const items = rows => rows.map((x, i) => { const it = vscode.CompletionItem ? new vscode.CompletionItem(x.Label, vscode.CompletionItemKind ? vscode.CompletionItemKind[KIND[x.Kind]] : undefined) : { label: x.Label };
        it.detail = x.Detail + (/^AD_/.test(x.From) ? ' · Application Dictionary' : ' · Code Dictionary'); it.insertText = x.Insert; if (x.Kind === 'value') it.filterText = x.Insert; it.sortText = String(i).padStart(5, '0'); return it; });
      if (!r.ad) return items(r.rows);
      const root = dictState.root, lib = adLib(root);   // JASAD V2: a column / list value: asked of the Application Dictionary (a child process), an answer later
      return lib.complete(r.ad, adProvider(root), lib.physicalOf(dictState.Query)(r.ad.table)).then(a => items(a.rows));
    }
  }, '.', ' ', '§', "'"));
  // JASAD I2: warnings as you type, refreshed on SAVE (not on every key): the rules CI will apply, before the push. ONE lib, devtools/code-facts/advise.js,
  //   run as the terminal's own verb (`code-facts advise <file> --json`) in a child process, so a save never waits on the extractor. One collection,
  //   code-facts-advise; its quick fixes: put this file on the table's line in <app>/questions.json (the lib's fix), a nearest table / column name,
  //   or Code Facts: New field. codeFacts.assist = off: nothing; hints-off: no Hint rows; codeFacts.adviseRules turns on a rule that is off by default.
  const adviseDiag = vscode.languages.createDiagnosticCollection('code-facts-advise'), adviseRows = new Map();
  context.subscriptions.push(adviseDiag);
  const SEV = { Warning: 'Warning', Information: 'Information', Hint: 'Hint' };
  function adviseNow(document) {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot || !document || !document.uri || document.uri.scheme === 'untitled' || !/\.m?js$/.test(document.uri.fsPath || '') || !document.uri.fsPath.startsWith(sourceRoot + path.sep)) return Promise.resolve(null);
    const rel = path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/'), cfg = vscode.workspace.getConfiguration ? vscode.workspace.getConfiguration('codeFacts') : null;
    const mode = String((cfg && cfg.get('assist')) || 'on'), extra = (cfg && cfg.get('adviseRules')) || [];
    if (mode === 'off' || !/^(?:viewer|modeller|erp|common)\//.test(rel)) { adviseDiag.delete(document.uri); adviseRows.delete(document.uri.fsPath); return Promise.resolve(null); }
    const args = [path.join(sourceRoot, 'devtools', 'code-facts', 'code-facts.js'), 'advise', rel, '--json', '--root', sourceRoot].concat(Array.isArray(extra) && extra.length ? ['--rules', extra.join(',')] : []);
    return new Promise(res => { const ch = cp.spawn(process.execPath, args, { cwd: sourceRoot, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }) }); let buf = '', err = '';
      ch.stdout.on('data', d => { buf += d; }); ch.stderr.on('data', d => { err += d; });
      ch.on('error', e => { out.appendLine('§CODEFACTS_ADVISE ' + rel + ' could not start node: ' + e.message); res(null); });
      ch.on('close', code => { let j = null; try { j = JSON.parse(buf); } catch (e) { /* not JSON */ }
        if (!j) { out.appendLine('§CODEFACTS_ADVISE ' + rel + ' gave no rows (exit ' + code + '): ' + String(err).split('\n')[0]); res(null); return; }   // a save handler never throws
        const rows = j.rows.filter(r => mode !== 'hints-off' || r.Severity !== 'Hint'); adviseRows.set(document.uri.fsPath, rows);
        if (!rows.length) adviseDiag.delete(document.uri);
        else adviseDiag.set(document.uri, rows.map(r => { const d = new vscode.Diagnostic(new vscode.Range(r.Line - 1, r.Col - 1, r.Line - 1, Math.max(r.Col, (r.EndCol || r.Col + 1) - 1)), r.Message + (r.Fix ? ' · Fix: ' + r.Fix : ''), vscode.DiagnosticSeverity[SEV[r.Severity]]);
          d.source = 'Code Facts'; d.code = 'code-facts.advise.' + r.Rule; return d; }));
        out.appendLine('§CODEFACTS_ADVISE file=' + rel + ' rows=' + rows.length + ' why=' + JSON.stringify(j.why || '')); res(rows); }); });
  }
  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(doc => { adviseNow(doc); }));
  async function adviseFix(rel, table) {
    const sourceRoot = findSourceRoot(context); if (!sourceRoot) return null;
    const r = require(path.join(sourceRoot, 'devtools', 'code-facts', 'advise.js')).fix({ root: sourceRoot, file: rel, table, write: true });
    out.appendLine('§CODEFACTS_ADVISE_FIX file=' + r.file + ' table=' + table + ' added=' + r.added); vscode.window.showInformationMessage('Code Facts: ' + rel + ' is now on "writes ' + table + '" in ' + r.file + ' (commit it; say in the PR why the new writer is needed)');
    return r;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.adviseFix', adviseFix));
  // JASAD O4 (bim-compiler prompts/JASAD_ROADMAP.md letter O; bim-ootb #4272): "What did my change break?", as a Java editor lists compile errors. ONE lib,
  //   devtools/code-facts/fields.js (fields) and broken_tables.js (R5, #4313: the SQL a table change broke), run as the terminal's own verb (`code-facts broken --tables --json`) in a child process; each row lands in the Problems list
  //   at its line (collection code-facts-broken: Error for app code, Warning for a test). A second command marks, in the open file, the fields that are
  //   set and read by no app code (collection code-facts-unread, Hints). Both are asked for by hand: a run reads the whole tree (about 15 s).
  const brokenDiag = vscode.languages.createDiagnosticCollection('code-facts-broken'), unreadDiag = vscode.languages.createDiagnosticCollection('code-facts-unread');
  context.subscriptions.push(brokenDiag, unreadDiag);
  const runVerb = (sourceRoot, args) => new Promise(res => { const ch = cp.spawn(process.execPath, [path.join(sourceRoot, 'devtools', 'code-facts', 'code-facts.js')].concat(args, ['--json', '--root', sourceRoot]), { cwd: sourceRoot, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }) });
    let buf = '', err = ''; ch.stdout.on('data', d => { buf += d; }); ch.stderr.on('data', d => { err += d; }); ch.on('error', e => res({ err: e.message }));
    ch.on('close', () => { try { res({ j: JSON.parse(buf) }); } catch (e) { res({ err: String(err || buf).trim().split('\n').pop() || 'no answer' }); } }); });
  const lineOf = (n, message, sev, code) => { const d = new vscode.Diagnostic(new vscode.Range(n - 1, 0, n - 1, 999), message, vscode.DiagnosticSeverity[sev]); d.source = 'Code Facts'; d.code = code; return d; };
  async function whatBroke() {
    const sourceRoot = findSourceRoot(context);
    if (!sourceRoot) { vscode.window.showInformationMessage('Code Facts: open the bim-ootb folder first'); return null; }
    const cfg = vscode.workspace.getConfiguration ? vscode.workspace.getConfiguration('codeFacts') : null, base = String((cfg && cfg.get('brokenBase')) || 'HEAD');
    const r = await runVerb(sourceRoot, ['broken', '--tables', '--base', base]);
    if (!r.j) { out.appendLine('§CODEFACTS_BROKEN gave no rows: ' + r.err); vscode.window.showInformationMessage('Code Facts: the check did not run: ' + r.err); return null; }
    brokenDiag.clear();
    const by = new Map(); for (const x of r.j.rows) (by.get(x.File) || by.set(x.File, []).get(x.File)).push(x);
    for (const [f, xs] of by) brokenDiag.set(vscode.Uri.file(path.join(sourceRoot, f)), xs.map(x => lineOf(x.Line, x.Message, x.Where === 'app' ? 'Error' : 'Warning', 'code-facts.broken.' + x.Kind)));
    out.appendLine(r.j.line);
    const st = r.j.stats, t = r.j.tables, ts = t.stats; out.appendLine(t.line); t.hidden.forEach(h => out.appendLine('  not judged: ' + h.Table + ' (' + h.File + ':' + h.Line + '), ' + h.HeldBy + ' holds a table of that name'));
    const said = [st.verdict === 'CLEAN' ? '' : st.read_sites + ' line(s) read a field nothing sets now (' + st.app + ' in app code, ' + st.tests + ' in tests)',
      ts.sites ? ts.sites + ' SQL statement(s) SQLite refuses now' : ts.verdict === 'INCONCLUSIVE' ? 'your table change could not be judged (see the Code Facts output)' : ''].filter(Boolean);
    vscode.window.showInformationMessage('Code Facts: ' + (said.length ? said.join(' · ') + (r.j.rows.length ? ': see the Problems list' : '') : 'nothing broken: no line reads a field your change left without a setter, and SQLite still accepts every statement it accepted'));
    return r.j;
  }
  async function unreadHere() {
    const sourceRoot = findSourceRoot(context), ed = vscode.window.activeTextEditor, file = ed && ed.document && ed.document.uri && ed.document.uri.fsPath;
    if (!sourceRoot || !file || !file.startsWith(sourceRoot + path.sep)) { vscode.window.showInformationMessage('Code Facts: open a file of the bim-ootb folder first'); return null; }
    const rel = path.relative(sourceRoot, file).split(path.sep).join('/'), r = await runVerb(sourceRoot, ['unread', rel]);
    if (!r.j) { out.appendLine('§CODEFACTS_UNREAD ' + rel + ' gave no rows: ' + r.err); return null; }
    const mine = r.j.rows.filter(x => x.File === rel && !x.Kept);   // O5: a field kept with `// KEEP: <why>` is not a hint
    if (mine.length) unreadDiag.set(ed.document.uri, mine.map(x => lineOf(x.Line, 'APP.' + x.Field + ' is set here; no app code reads it' + (x.TestReads ? ' (read by ' + x.TestFiles + ')' : ''), 'Hint', 'code-facts.unread'))); else unreadDiag.delete(ed.document.uri);
    out.appendLine('§CODEFACTS_UNREAD file=' + rel + ' set_never_read=' + mine.length);
    vscode.window.showInformationMessage('Code Facts: ' + (mine.length ? mine.length + ' field(s) of this file are set and read by no app code: see the Problems list' : 'every field this file sets is read somewhere'));
    return mine;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.whatBroke', whatBroke));
  // JASAD R3: Code Facts: Review my branch = the terminal's `code-facts review` (ONE lib, devtools/code-facts/review.js); its rows in the Problems list, a row with no file in the output
  const reviewDiag = vscode.languages.createDiagnosticCollection('code-facts-review'); context.subscriptions.push(reviewDiag);
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.review', async () => {
    const sourceRoot = findSourceRoot(context); if (!sourceRoot) { vscode.window.showInformationMessage('Code Facts: open the bim-ootb folder first'); return null; }
    vscode.window.showInformationMessage('Code Facts: reading your branch and the commit it left origin/main at (a few minutes)');
    const r = await runVerb(sourceRoot, ['review']);
    if (!r.j) { out.appendLine('§CODEFACTS_REVIEW gave no rows: ' + r.err); vscode.window.showInformationMessage('Code Facts: the review did not run: ' + r.err); return null; }
    reviewDiag.clear(); const by = new Map(); for (const x of r.j.rows) if (x.File) (by.get(x.File) || by.set(x.File, []).get(x.File)).push(x); else out.appendLine('  ' + x.Message);
    for (const [f, xs] of by) reviewDiag.set(vscode.Uri.file(path.join(sourceRoot, f)), xs.map(x => lineOf(Math.max(1, x.Line), x.Message, x.Severity, 'code-facts.review.' + x.Kind)));
    out.appendLine(r.j.line); vscode.window.showInformationMessage('Code Facts: ' + (r.j.rows.length ? r.j.rows.length + ' row(s), ' + r.j.stats.to_do + ' to do: see the Problems list' : 'nothing to say about this branch'));
    return r.j;
  }));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.unreadHere', unreadHere));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.adviseFile', () => { const ed = vscode.window.activeTextEditor; return ed && ed.document ? adviseNow(ed.document) : null; }));
  context.subscriptions.push(vscode.languages.registerCodeActionsProvider(JS, {
    provideCodeActions(document, range, ctx) {
      const acts = [], sourceRoot = findSourceRoot(context), rel = sourceRoot ? path.relative(sourceRoot, document.uri.fsPath).split(path.sep).join('/') : '';
      // the row is found again by rule and place: VS Code hands the code-action provider COPIES of the diagnostics (an own property does not survive)
      const mine = adviseRows.get(document.uri.fsPath) || [], rowOf = d => mine.find(r => 'code-facts.advise.' + r.Rule === String(d.code) && r.Line - 1 === d.range.start.line && r.Col - 1 === d.range.start.character);
      for (const d of ((ctx && ctx.diagnostics) || []).filter(x => String(x.code || '').startsWith('code-facts.advise.') && rowOf(x))) {
        const r = rowOf(d), act = (title, preferred) => { const a = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix); a.diagnostics = [d]; a.isPreferred = !!preferred; acts.push(a); return a; };
        if (r.Rule === 'undeclared-writer') act('Put ' + rel + ' on "writes ' + r.Table + '" in ' + rel.split('/')[0] + '/questions.json', true).command = { command: 'codeFacts.adviseFix', title: 'add the writer', arguments: [rel, r.Table] };
        else if ((r.Rule === 'unknown-table' || r.Rule === 'unknown-column') && vscode.WorkspaceEdit) for (const n of r.Nearest || []) { const a = act('Change to ' + n), e = new vscode.WorkspaceEdit(); e.replace(document.uri, d.range, n); a.edit = e; }
        else if (r.Rule === 'new-field') act('Declare the owner of ' + r.Name + ' (Code Facts: New field)').command = { command: 'codeFacts.newThing', title: 'new field', arguments: ['field', { file: rel, name: r.Name }] };
      }
      return acts;
    }
  }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }));
  // JASAD I3: Code Facts: Insert a read / write of a table… (the terminal's `code-facts pattern`, the SAME lib devtools/code-facts/pattern.js): pick the table,
  //   Read or Write, a ranked shape; it inserts TEXT at the cursor (a comment naming the example, the statement on the handle with ? parameters). It
  //   never writes a file. insertPattern(table?, mode?, rank?) -> { ok, rows, text }
  async function insertPattern(table, mode, rank) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary' };
    const PT = require(path.join(st.root, 'devtools', 'code-facts', 'pattern.js')), ed = vscode.window.activeTextEditor;
    const file = ed && ed.document && ed.document.uri && ed.document.uri.fsPath ? path.relative(st.root, ed.document.uri.fsPath).split(path.sep).join('/') : '';
    if (!/^(?:viewer|modeller|erp|common)\//.test(file)) { vscode.window.showWarningMessage('Code Facts: open a file of viewer / modeller / erp / common first (the pattern is copied from that app)'); return { ok: false, why: 'not an app file' }; }
    if (!table) { const app = file.split('/')[0], ts = new st.Query('CF_Table', 'Apps LIKE ? AND Kind NOT IN (?, ?)').setParameters('%' + app + '%', 'run-time name', 'none').setSelectColumns('Name', 'Readers', 'Writers').setOrderBy('Readers + Writers DESC, Name').list();
      const p = await vscode.window.showQuickPick(ts.map(t => ({ label: t.Name, description: t.Writers + ' writers, ' + t.Readers + ' readers' })), { title: 'Code Facts: insert a read / write of a table', placeHolder: 'the tables of ' + app }); if (!p) return { ok: false, why: 'cancelled' }; table = p.label; }
    if (!mode) { const p = await vscode.window.showQuickPick([{ label: 'Read', m: 'R' }, { label: 'Write', m: 'W' }], { title: 'Code Facts: ' + table }); if (!p) return { ok: false, why: 'cancelled' }; mode = p.m; }
    const r = PT.pattern({ file, table, mode, Q: st.Query });
    if (!r.rows.length) { vscode.window.showInformationMessage('Code Facts: ' + r.why); return { ok: true, rows: [], why: r.why }; }
    let row = rank != null ? r.rows.find(x => x.Rank === rank) : null;
    if (!row) { const p = await vscode.window.showQuickPick(r.rows.map(x => ({ label: x.Rank + '. ' + x.SqlText, description: 'used ' + x.Uses + ' · ' + (x.Handle || 'no handle') + ' · ' + x.ExampleFile + ':' + x.ExampleLine, x })), { title: 'Code Facts: how ' + r.app + ' ' + (mode === 'W' ? 'writes ' : 'reads ') + table + ' (most used first)', matchOnDescription: true }); if (!p) return { ok: false, why: 'cancelled' }; row = p.x; }
    const at = ed.selection.active, indent = (/^\s*/.exec(ed.document.lineAt(at.line).text) || [''])[0], text = PT.insertText(row, Object.assign({ shapes: r.rows.length, indent }, r));
    await ed.edit(b => b.insert(at, text));
    out.appendLine('§CODEFACTS_PATTERN ' + PT.line(r) + ' inserted=rank ' + row.Rank + (mode === 'W' ? ' (a write: Code Facts shows undeclared-writer on save until the file is on its table\'s line)' : ''));
    return { ok: true, rows: r.rows, text };
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.insertPattern', insertPattern));
  // rows that name a file and a line become a pick list (Enter opens the place); anything else is printed in the Code Facts output
  async function dictShow(title, rows, value) {
    if (!rows) { out.appendLine(title + ' = ' + value); out.show(true); return; }
    out.appendLine(title + ': ' + rows.length + ' row(s)');
    if (!rows.length || rows[0].File == null || rows[0].Line == null) { rows.forEach(r => out.appendLine('  ' + Object.keys(r).map(k => k + '=' + r[k]).join('  '))); out.show(true); return; }
    const items = rows.map(r => r.Step != null   // an outline row: the step is what is read, its line and what it calls / touches stand beside it
      ? { label: r.Step, description: [':' + r.Line, r.Calls, r.Touches].filter(Boolean).join(' · '), row: r }
      : { label: r.File + ':' + r.Line, description: Object.keys(r).filter(k => k !== 'File' && k !== 'Line').map(k => String(r[k])).join(' · '), row: r });
    const pick = await vscode.window.showQuickPick(items, { title: title + ' · ' + rows.length + ' place(s)', placeHolder: 'Enter opens the place', matchOnDescription: true });
    if (pick) { const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(dictState.root, pick.row.File))); const ed = await vscode.window.showTextDocument(doc);
      if (ed && vscode.Selection) { const p = new vscode.Position(pick.row.Line - 1, 0); ed.selection = new vscode.Selection(p, p); if (ed.revealRange) ed.revealRange(new vscode.Range(p, p), vscode.TextEditorRevealType ? vscode.TextEditorRevealType.InCenter : undefined); } }
  }
  const dictReady = async () => { const st = await dictLoad(false); if (!st) return null; if (!st.ok) { vscode.window.showWarningMessage('Code Facts: ' + codeDict.missingText(st)); return null; } return st; };
  const wordUnderCursor = () => { const ed = vscode.window.activeTextEditor; if (!ed || !ed.document) return ''; const t = dictTableAt(ed.document, ed.selection.active); return t ? t.Name : ''; };
  // askSaved(name?, args?, show?) -> { ok, rows | value } ; with no name it asks (a pick list of the saved questions, then one box per argument)
  async function askSaved(name, args, show) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary' };
    const S = require(path.join(st.root, 'devtools', 'code-facts', 'saved.js')); let list; try { list = S.list(); } catch (e) { vscode.window.showWarningMessage('Code Facts: ' + e.message); return { ok: false, why: e.message }; }
    if (!name) { const p = await vscode.window.showQuickPick(list.map(q => ({ label: '@' + q.name, description: q.what, q })), { title: 'Code Facts: ask a saved question', placeHolder: 'the same list as: code-facts q @' }); if (!p) return { ok: false, why: 'cancelled' }; name = p.q.name; }
    const q = list.find(x => x.name === name); if (!q) return { ok: false, why: 'no saved question "@' + name + '"' };
    args = (args || []).slice();
    for (let i = args.length; i < S.arity(q); i++) { const v = await vscode.window.showInputBox({ title: '@' + q.name + ': ' + q.what, prompt: 'argument ' + (i + 1) + ' (e.g. ' + String(q.example || '').split(/\s+/)[i + 1] + ')', value: i === 0 ? wordUnderCursor() : '' }); if (v == null) return { ok: false, why: 'cancelled' }; args.push(v); }
    st.legacy = legacyRoot(); const r = codeDict.ask(st, name, args);
    if (!r.ok) { vscode.window.showWarningMessage('Code Facts: ' + r.why); return r; }
    if (r.say) out.appendLine('@' + name + ': ' + r.say);
    if (show !== false) await dictShow('@' + name + (args.length ? ' ' + args.join(' ') : ''), r.rows, r.value);
    return r;
  }
  async function whoTouchesTable(table, show) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary' };
    table = table || wordUnderCursor() || await vscode.window.showInputBox({ title: 'Code Facts: who touches this table', prompt: 'a table name (e.g. element_transforms)' });
    if (!table) return { ok: false, why: 'cancelled' };
    if (!st.tables.has(String(table).toLowerCase())) { vscode.window.showWarningMessage('Code Facts: "' + table + '" is not a table of the Code Dictionary'); return { ok: false, why: 'not a table' }; }
    const rows = codeDict.access(st, table); if (show !== false) await dictShow('who touches ' + table, rows); return { ok: true, rows };
  }
  // the build is the terminal's own (scripts/gen_code_dict.js), as a child process; then the add-on reads the new file
  function dictBuild() {
    const sourceRoot = findSourceRoot(context); if (!sourceRoot) return Promise.resolve({ ok: false });
    out.appendLine('Code Dictionary: building (node scripts/gen_code_dict.js) …'); out.show(true);
    return new Promise(res => { const ch = cp.spawn(process.execPath, [path.join(sourceRoot, 'scripts', 'gen_code_dict.js')], { cwd: sourceRoot, env: Object.assign({}, process.env, { ELECTRON_RUN_AS_NODE: '1' }) }); let buf = '';
      ch.stdout.on('data', d => { buf += d; }); ch.stderr.on('data', d => { buf += d; });
      ch.on('close', code => { buf.split('\n').filter(l => /^§CODE_DICT( app=|_OUT)/.test(l)).forEach(l => out.appendLine('  ' + l.slice(0, 300))); dictLoad(true).then(st => { out.appendLine('Code Dictionary: ' + (code === 0 && st && st.ok ? 'built · ' + st.tables.size + ' tables' : 'NOT built (exit ' + code + ')')); res({ ok: code === 0 && !!(st && st.ok), tables: st && st.ok ? st.tables.size : 0 }); }); });
      ch.on('error', e => { out.appendLine('Code Dictionary: could not start node: ' + e.message); res({ ok: false }); }); });
  }
  // G9b: the outline of the function the cursor is in (the terminal's `q @outline`, with nothing to type). outlineHere(file?, line?, show?) -> { ok, fn, rows }
  async function outlineHere(file, line, show) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary' };
    const ed = vscode.window.activeTextEditor;
    if (file == null) { if (!ed || !ed.document) return { ok: false, why: 'no open file' }; file = path.relative(st.root, ed.document.uri.fsPath).split(path.sep).join('/'); line = ed.selection.active.line + 1; }
    const fn = codeDict.functionAt(st, file, line);
    if (!fn) { vscode.window.showWarningMessage('Code Facts: line ' + line + ' of ' + file + ' is in no named function the Code Dictionary knows (top-level code has no outline; a file outside viewer / modeller / erp / common is not in it)'); return { ok: false, why: 'no function' }; }
    const rows = codeDict.outline(st, file, fn);
    if (!rows.length) { vscode.window.showInformationMessage('Code Facts: ' + fn.Name + ' has no step to list (arithmetic only, or an empty body)'); return { ok: true, fn, rows }; }
    if (show !== false) await dictShow('outline of ' + fn.Name + ' (' + file + ':' + fn.Line + ')', rows);
    return { ok: true, fn, rows };
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.outlineHere', outlineHere));
  // G10: who calls the function the cursor is in (the terminal's `q @callers`, narrowed to this very function). callersHere(file?, line?, show?) -> { ok, fn, rows }
  async function callersHere(file, line, show) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary' };
    const ed = vscode.window.activeTextEditor;
    if (file == null) { if (!ed || !ed.document) return { ok: false, why: 'no open file' }; file = path.relative(st.root, ed.document.uri.fsPath).split(path.sep).join('/'); line = ed.selection.active.line + 1; }
    const fn = codeDict.functionAt(st, file, line);
    if (!fn) { vscode.window.showWarningMessage('Code Facts: line ' + line + ' of ' + file + ' is in no named function the Code Dictionary knows'); return { ok: false, why: 'no function' }; }
    const rows = codeDict.callers(st, file, fn);
    if (!rows.length) { vscode.window.showInformationMessage('Code Facts: no call to ' + fn.Name + ' that the text proves (it may be handed over as a value, called as a method of an object, or wired to an event)'); return { ok: true, fn, rows }; }
    if (show !== false) await dictShow('who calls ' + fn.Name + ' (' + file + ':' + fn.Line + ')', rows);
    return { ok: true, fn, rows };
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.callersHere', callersHere));
  // JASAD A2: the impact of the function the cursor is in (the terminal's `code-facts impact <file> <function>`, from the SAME lib devtools/code-facts/impact.js).
  //   impactHere(file?, line?, show?, all?) -> { ok, fn, rows, quiet }
  async function impactHere(file, line, show, all) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary' };
    const ed = vscode.window.activeTextEditor;
    if (file == null) { if (!ed || !ed.document) return { ok: false, why: 'no open file' }; file = path.relative(st.root, ed.document.uri.fsPath).split(path.sep).join('/'); line = ed.selection.active.line + 1; }
    const fn = codeDict.functionAt(st, file, line);
    if (!fn) { vscode.window.showWarningMessage('Code Facts: line ' + line + ' of ' + file + ' is in no named function the Code Dictionary knows'); return { ok: false, why: 'no function' }; }
    const r = require(path.join(st.root, 'devtools', 'code-facts', 'impact.js')).impact(st.Query, { file, fn: fn.Name, line: fn.Line, all: !!all });
    if (!r.ok) { vscode.window.showWarningMessage('Code Facts: ' + r.why); return r; }
    if (r.quiet) vscode.window.showInformationMessage('Code Facts: ' + r.quiet);
    if (show !== false) await dictShow('impact of ' + fn.Name + ' (' + file + ':' + fn.Line + ')', r.rows.map(x => Object.assign({}, x, x.Kind === 'proved by' ? { File: x.Name, Line: 1, Name: x.File } : { File: x.File || file, Line: x.Line || (x.File ? 1 : fn.Line) })));   // Enter opens the place: a witness opens at its first line
    return { ok: true, fn, rows: r.rows, quiet: r.quiet };
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.impactHere', impactHere));
  // JASAD R7 (bim-ootb #4319): Code Facts: Run the witnesses of my change = the terminal's `code-facts impact --changed --run` in a child process; each verdict lands in the
  //   Problems list on the file its witness proves (collection code-facts-witness: FAIL an Error, PASS a note, anything else a Warning). It gates nothing.
  // JASAD AA1: the save move in the editor (lib/save_move.js over scripts/dict_save_freeze.js and W-DICT-SAVE).
  const saveDiag = vscode.languages.createDiagnosticCollection('code-facts-saves'); context.subscriptions.push(saveDiag);
  const saves = fn => (...a) => { const root = findSourceRoot(context); if (!root) { vscode.window.showInformationMessage('Code Facts: open the bim-ootb folder first'); return null; } return fn(require('./lib/save_move'), root, ...a); };
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.saveKeep', saves((M, root) => M.keep(vscode, out, root))));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.saveWrite', saves((M, root) => M.write(vscode, out, root))));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.saveProve', saves((M, root) => M.prove(vscode, out, root, saveDiag))));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.saveStays', saves((M, root, rel, line, why) => M.recordStays(vscode, out, root, rel, line, why))));
  context.subscriptions.push(vscode.languages.registerCodeActionsProvider(JS, { provideCodeActions(document, range, ctx) {
    return (ctx.diagnostics || []).filter(d => d.source === 'W-DICT-SAVE' && d.code === 'save-left').map(d => { const root = findSourceRoot(context), a = new vscode.CodeAction('Record why this save stays hand-written', vscode.CodeActionKind.QuickFix);
      a.command = { command: 'codeFacts.saveStays', title: a.title, arguments: [path.relative(root, document.uri.fsPath).split(path.sep).join('/'), d.range.start.line + 1] }; a.diagnostics = [d]; return a; });
  } }));
  const witDiag = vscode.languages.createDiagnosticCollection('code-facts-witness');
  context.subscriptions.push(witDiag);
  async function runMyWitnesses() {
    const sourceRoot = findSourceRoot(context); if (!sourceRoot) { vscode.window.showInformationMessage('Code Facts: open the bim-ootb folder first'); return null; }
    out.appendLine('§CODEFACTS_WITNESS_RUN started (fast-tier witnesses only, one at a time)');
    const r = await runVerb(sourceRoot, ['impact', '--changed', '--run', '--base', baseRef()]);
    if (!r.j || !r.j.run) { const why = r.err || 'no answer'; out.appendLine('§CODEFACTS_WITNESS_RUN gave no rows: ' + why); vscode.window.showWarningMessage('Code Facts: ' + why); return null; }
    witDiag.clear(); const x = r.j.run, by = new Map();
    for (const w of x.ran) { (by.get(w.Target) || by.set(w.Target, []).get(w.Target)).push(lineOf(w.TargetLine, w.Verdict + ': ' + w.Witness + ' · ' + w.Said, w.Verdict === 'PASS' ? 'Information' : w.Verdict === 'FAIL' || w.Verdict === 'TIMEOUT' ? 'Error' : 'Warning', 'code-facts.witness.' + w.Verdict)); out.appendLine('  ' + w.Verdict + ' ' + w.Witness + ' ' + w.Seconds + ' s · ' + w.Said); }
    for (const [f, ds] of by) witDiag.set(vscode.Uri.file(path.join(sourceRoot, f)), ds);
    x.listed.forEach(w => out.appendLine('  not run: ' + w.Witness + ' · ' + w.NotRun)); out.appendLine(x.line); lensChanged.fire();
    vscode.window.showInformationMessage('Code Facts: ' + (x.stats.ran ? x.stats.ran + ' witness(es) run: ' + x.stats.pass + ' PASS, ' + x.stats.fail + ' FAIL, ' + (x.stats.inconclusive + x.stats.no_verdict) + ' without a clear verdict' : 'no witness of this change is in the fast tier') + '; ' + (x.stats.listed + x.stats.more) + ' not run (the reasons are in the Code Facts output)');
    return r.j;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.runMyWitnesses', runMyWitnesses));
  // JASAD E1: Code Facts: New … (the terminal's `code-facts new`, the SAME lib devtools/code-facts/new.js). newThing(kind?, cols?, write?) -> the lib's result.
  //   With no kind it asks: a pick list of the kinds, one box per column (the open file pre-filled), then "Write it" or "Dry run".
  async function newThing(kind, cols, write) {
    const sourceRoot = findSourceRoot(context); if (!sourceRoot) return { refused: 'no bim-ootb folder' };
    const NW = require(path.join(sourceRoot, 'devtools', 'code-facts', 'new.js')), ed = vscode.window.activeTextEditor;
    const here = ed && ed.document && ed.document.uri && ed.document.uri.fsPath ? path.relative(sourceRoot, ed.document.uri.fsPath).split(path.sep).join('/') : '';
    const ASK = { writer: ['file', 'table', 'function'], field: ['file', 'name', 'holds'], witness: ['for'], question: ['name', 'query', 'what'] };
    if (!kind) { const p = await vscode.window.showQuickPick(NW.KINDS.map(k => ({ label: k, description: ASK[k].map(c => '--' + c).join(' ') })), { title: 'Code Facts: New …', placeHolder: 'what to start' }); if (!p) return { refused: 'cancelled' }; kind = p.label; }
    cols = Object.assign({}, cols || {});
    for (const c of ASK[kind] || []) if (cols[c] == null) { const v = await vscode.window.showInputBox({ title: 'Code Facts: new ' + kind, prompt: '--' + c, value: (c === 'file' || c === 'for') ? here : '' }); if (v == null) return { refused: 'cancelled' }; cols[c] = v; }
    if (write == null) { const p = await vscode.window.showQuickPick([{ label: 'Write it', w: true }, { label: 'Dry run (show what it would write)', w: false }], { title: 'Code Facts: new ' + kind }); if (!p) return { refused: 'cancelled' }; write = p.w; }
    const r = NW.make(Object.assign({ root: sourceRoot, kind, write: !!write }, cols));
    if (r.refused) vscode.window.showWarningMessage('Code Facts: new ' + kind + ': ' + r.refused);
    r.edits.forEach(e => out.appendLine((r.write ? 'wrote ' : 'would write ') + e.file + ':\n' + (e.show || '')));
    if (r.printed) out.appendLine(r.printed);
    if (r.witness && !r.refused) out.appendLine('then run: ' + r.witness);
    out.appendLine(r.line); out.show(true);
    return r;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.newThing', newThing));
  // ── PART G, G12 S1 (W-CODEFACTS-PANEL): the touch panel. For the function the cursor is in: its @touches rows, its outline, and which shapes of a light model those rows light.
  //    Table-first; it shows what the code WOULD touch (nothing is run). lib/touch_panel.js builds the one object; the webview only draws it. It follows the cursor once opened.
  const touchPanelLib = require('./lib/touch_panel');
  let touchView = null, touchTimer = null, touchLast = null;
  const relOf = (st, doc) => path.relative(st.root, doc.uri.fsPath).split(path.sep).join('/');
  // touchAt(file, line) -> the panel's object for that place (no window needed: the witness and the panel share it)
  async function touchAt(file, line) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary', file, line };
    let model; try { model = touchPanelLib.load(st.root); } catch (e) { return { ok: false, why: 'no light model', file, line, message: 'devtools/code-facts/light_model*.json could not be read: ' + e.message }; }
    return touchPanelLib.build(st, model, file, line);
  }
  async function touchPost(file, line) { const o = await touchAt(file, line); touchLast = o; if (touchView) touchView.webview.postMessage({ touch: o }); return o; }
  async function touchPanel(file, line) {
    const st = await dictReady(); if (!st) return { ok: false, why: 'no dictionary' };
    const ed = vscode.window.activeTextEditor;
    if (file == null && ed && ed.document) { file = relOf(st, ed.document); line = ed.selection.active.line + 1; }
    if (!touchView) {
      let model; try { model = touchPanelLib.load(st.root); } catch (e) { vscode.window.showWarningMessage('Code Facts: the light model could not be read: ' + e.message); return { ok: false, why: 'no light model' }; }
      touchView = vscode.window.createWebviewPanel('codeFactsTouch', 'Code Facts: what it touches', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, { enableScripts: true, localResourceRoots: [] });
      touchView.webview.html = touchPanelLib.html(model, require('crypto').randomBytes(16).toString('hex'));
      touchView.onDidDispose(() => { touchView = null; });
      touchView.webview.onDidReceiveMessage(async m => {
        if (m && m.ready && touchLast) touchView.webview.postMessage({ touch: touchLast });
        if (m && m.open && m.open.file) { const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(dictState.root, m.open.file))); const e2 = await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.One, preserveFocus: false });
          if (e2 && vscode.Selection) { const p = new vscode.Position(Math.max(0, m.open.line - 1), 0); e2.selection = new vscode.Selection(p, p); if (e2.revealRange) e2.revealRange(new vscode.Range(p, p), vscode.TextEditorRevealType ? vscode.TextEditorRevealType.InCenter : undefined); } } });
    }
    if (file == null) return { ok: true, opened: true };
    return touchPost(file, line);
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.touchPanel', touchPanel));
  if (vscode.window.onDidChangeTextEditorSelection) context.subscriptions.push(vscode.window.onDidChangeTextEditorSelection(ev => {
    if (!touchView || !dictState || !dictState.ok || !ev || !ev.textEditor || !ev.textEditor.document || !ev.textEditor.document.uri || !ev.textEditor.document.uri.fsPath) return;
    const file = relOf(dictState, ev.textEditor.document), line = (ev.selections && ev.selections[0] ? ev.selections[0].active.line : ev.textEditor.selection.active.line) + 1;
    if (file.startsWith('..')) return;
    clearTimeout(touchTimer); touchTimer = setTimeout(() => { touchPost(file, line).catch(() => {}); }, 150);   // the cursor moves often: one answer after it rests
  }));
  // JASAD R6: a comment's legacy citation (`MInvoice.java:1234`) is a link into the checkout the setting bimDevtools.legacyRoot names; without it there is no link and the hover says so.
  //   All logic: lib/port_links.js (the reader is the dictionary's own, scripts/lib/ports.js). Code Facts: Find the port of a Java class… = the terminal's `q @ports-of`.
  const portLinks = require('./lib/port_links');
  function legacyRoot() { return String(vscode.workspace.getConfiguration('bimDevtools').get('legacyRoot') || ''); }
  if (vscode.languages.registerDocumentLinkProvider) context.subscriptions.push(vscode.languages.registerDocumentLinkProvider(JS, {
    provideDocumentLinks(document) { const root = findSourceRoot(context); if (!root) return [];
      return portLinks.links(root, document.getText(), legacyRoot()).map(x => { const l = new vscode.DocumentLink(new vscode.Range(x.line - 1, x.col, x.line - 1, x.endCol), vscode.Uri.file(x.abs).with({ fragment: 'L' + x.javaLine })); l.tooltip = x.tip; return l; }); }
  }));
  context.subscriptions.push(vscode.languages.registerHoverProvider(JS, {
    provideHover(document, position) { if (!/\.java:\d/.test(document.lineAt(position.line).text)) return null;
      const root = findSourceRoot(context), t = root && portLinks.hover(root, document.getText(), position.line + 1, position.character, legacyRoot()); return t ? new vscode.Hover(new vscode.MarkdownString(t)) : null; }
  }));
  // findPort(name?, show?) -> { ok, rows, say }
  async function findPort(name, show) {
    name = name || await vscode.window.showInputBox({ title: 'Code Facts: find the port of a Java class', prompt: 'a Java class, or Class.method (e.g. MInvoice.completeIt)' }); if (!name) return { ok: false, why: 'cancelled' };
    const r = await askSaved('ports-of', [name], show); if (r.ok && r.say && show !== false) vscode.window.showInformationMessage('Code Facts: ' + r.say); return r;
  }
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.findPort', findPort));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.askSaved', askSaved));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.whoTouchesTable', whoTouchesTable));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.dictBuild', dictBuild));
  context.subscriptions.push(vscode.commands.registerCommand('codeFacts.about', (word) => require('./lib/about_pick').run(vscode, dictLoad, out, word)));   // JASAD T0: "What do we already have about…"

  // For the node witness: when the first fresh copy is ready, and which index file the providers read now.
  return {
    about: (word) => require('./lib/about_pick').run(vscode, dictLoad, out, word), adStats: () => (adKept ? adKept.stats : null), completeAt, adviseNow, adviseFix, insertPattern, adviseDiag: () => adviseDiag, askSaved, findPort, whoTouchesTable, outlineHere, callersHere, impactHere, newThing, touchAt, touchPanel, dictBuild, whenDict: () => dictLoad(false), reloadDict: () => dictLoad(true),
    costIfDeployed, heapImpact, heapStatusText, statusText, lenses, shipRunLocal, shipCheck, shipFetchBack, shipDeploy, steps: () => STEPS,
    whenFresh: () => firstRefresh,
    indexFile: () => { const f = getFields(); return f ? f.file : null; },
    refreshRuns: () => (refresher ? refresher.runs() : 0),
    judgeCatalog,
    judgeCorePure
  };
}

function deactivate() {}

module.exports = { activate, deactivate };
