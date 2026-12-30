// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — compiler_master.js: the ONE answer to "which bim-compiler tree is master?" (bim-compiler prompts/SQLiteIDEMPIERE.md §G6-h SPEC).
// Callers: scripts/bump.js (the press's parity bridge) and common/door/legacy_cli.js (its two scripts). Witness: tests/witness_bump_parity.js P13/P14.
// The primary checkout ~/bim-compiler is usually on another lane's branch, so a caller that must run master's scripts gets a tree of origin/master's commit:
// ~/.cache/bim_compiler_master/<sha12>, made ONCE per commit under a lock and never switched afterwards (a run already using the previous commit keeps its files).
// The gitignored inputs (node_modules, build/erp/*.db) are symlinked from the repo. Old commit trees: the newest KEEP stay; an older one is removed only when no
// process has its cwd inside it and its .ready is over an hour old. READ THE § LINES: §COMPILER_MASTER tree=… sha=… made=Y|N, §COMPILER_MASTER_PRUNE, §COMPILER_MASTER_ERR.
// Never edits the repo's own working tree.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');

// cone mode: also every top-level file of scripts/ and build/ (doc_poster.js, erp_engine.js, the legacy_bimdoc_*.sh); NOT scripts/film_* (1.5 GB of tracked film output)
const SPARSE = ['scripts/bridge', 'build/erp', 'iDempiereOOTB'], LINKS = ['node_modules', 'build/erp/*.db'], KEEP = 2;
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const git = (a, cwd, t) => spawnSync('git', a, { cwd, encoding: 'utf8', timeout: t || 120000 });

// each LINKS entry: a path, or <dir>/*<ext> (every such file of the repo's dir); linked when the tree does not have it (gitignored)
function linkInputs(repo, dir, links) {
  let n = 0;
  for (const l of links) {
    const m = /^(.*)\/\*(\.[\w]+)$/.exec(l);
    const names = m ? (fs.existsSync(path.join(repo, m[1])) ? fs.readdirSync(path.join(repo, m[1])).filter(f => f.endsWith(m[2])).map(f => path.join(m[1], f)) : []) : [l];
    for (const rel of names) {
      const src = path.join(repo, rel), dst = path.join(dir, rel);
      if (!fs.existsSync(src) || fs.existsSync(dst)) continue;
      fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.symlinkSync(src, dst); n++;
    }
  }
  return n;
}

function inUse(dir) {
  try { return fs.readdirSync('/proc').filter(p => /^\d+$/.test(p)).some(p => { try { const c = fs.readlinkSync('/proc/' + p + '/cwd'); return c === dir || c.startsWith(dir + '/'); } catch (e) { return false; } }); }
  catch (e) { return true; }   // cannot tell: keep it
}

function prune(repo, base, current, say) {
  const trees = fs.readdirSync(base).filter(d => /^[0-9a-f]{12}$/.test(d) && fs.existsSync(path.join(base, d, '.ready')))
    .map(d => ({ d, dir: path.join(base, d), t: fs.statSync(path.join(base, d, '.ready')).mtimeMs })).sort((a, b) => b.t - a.t);
  for (const x of trees.slice(KEEP)) {
    if (x.dir === current || Date.now() - x.t < 3600e3 || inUse(x.dir)) continue;
    const r = git(['worktree', 'remove', '--force', x.dir], repo);
    say(`§COMPILER_MASTER_PRUNE tree=${x.dir} removed=${r.status === 0 ? 'Y' : 'N ' + String(r.stderr).trim().slice(0, 120)}`);
  }
}

// compilerTree({ repo, base, sparse, links, log }) -> the tree of origin/master's commit, or null (no git repo / no origin/master; the caller decides, the line says why)
function compilerTree(o) {
  o = o || {};
  const repo = path.resolve(o.repo || path.join(os.homedir(), 'bim-compiler')), base = o.base || process.env.COMPILER_MASTER_CACHE || path.join(os.homedir(), '.cache', 'bim_compiler_master');   // the env: a witness's temp cache
  const say = o.log || (l => console.error(l));
  if (!fs.existsSync(path.join(repo, '.git'))) { say(`§COMPILER_MASTER_ERR repo=${repo} not a git checkout`); return null; }
  const f = git(['fetch', '-q', 'origin', 'master'], repo);
  if (f.status !== 0) say(`§COMPILER_MASTER_ERR fetch failed (${String(f.stderr || f.error || '').trim().slice(0, 120)}) - using the last fetched origin/master`);
  const rv = git(['rev-parse', 'origin/master'], repo), sha = String(rv.stdout || '').trim();
  if (rv.status !== 0 || !/^[0-9a-f]{40}$/.test(sha)) { say(`§COMPILER_MASTER_ERR repo=${repo} has no origin/master`); return null; }
  fs.mkdirSync(base, { recursive: true });
  const dir = path.join(base, sha.slice(0, 12)), ready = path.join(dir, '.ready'), lock = dir + '.lock';
  let made = 'N';
  for (let waited = 0; !fs.existsSync(ready);) {
    try { fs.mkdirSync(lock); } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let age = 0; try { age = Date.now() - fs.statSync(lock).mtimeMs; } catch (x) { continue; }
      if (age > 600e3) { fs.rmSync(lock, { recursive: true, force: true }); say(`§COMPILER_MASTER_ERR stale lock removed ${lock} age_s=${Math.round(age / 1000)}`); continue; }
      if (waited > 300e3) { say(`§COMPILER_MASTER_ERR waited ${waited / 1000}s for ${lock}`); return null; }
      sleep(500); waited += 500; continue;
    }
    try {
      if (!fs.existsSync(ready)) {
        if (fs.existsSync(dir)) git(['worktree', 'remove', '--force', dir], repo);   // a half-made tree of a crashed run (no .ready)
        git(['worktree', 'prune'], repo);
        const a = git(['worktree', 'add', '--detach', '--no-checkout', dir, sha], repo);
        if (a.status !== 0) { say(`§COMPILER_MASTER_ERR worktree add: ${String(a.stderr).trim().slice(0, 200)}`); return null; }
        git(['sparse-checkout', 'set', '--cone', ...(o.sparse || SPARSE)], dir);
        const c = git(['checkout', '-q'], dir, 600000);
        if (c.status !== 0) { say(`§COMPILER_MASTER_ERR checkout: ${String(c.stderr).trim().slice(0, 200)}`); return null; }
        fs.writeFileSync(ready, sha + '\n'); made = 'Y';
      }
    } finally { fs.rmSync(lock, { recursive: true, force: true }); }
  }
  const n = linkInputs(repo, dir, o.links || LINKS);   // every call: an input the repo gained since (a new build/erp/*.db) is linked too
  say(`§COMPILER_MASTER tree=${dir} sha=${sha.slice(0, 12)} made=${made} linked=${n}`);
  try { prune(repo, base, dir, say); } catch (e) { say(`§COMPILER_MASTER_ERR prune: ${e.message}`); }
  return dir;
}

module.exports = { compilerTree, linkInputs };
