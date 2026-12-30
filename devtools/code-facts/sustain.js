// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/JASAD_ROADMAP.md J1 (the SUSTAIN ratchets). Witness: devtools/code-facts/tests/witness_sustain.js
//   (W-SUSTAIN). Read the log after every run: exit code is not evidence.
// ISSUE: how hard the code base is to keep up grows unseen (long files, two versions of one library, files that always change together, commits
//   that touch everything, the service-worker file in half the commits). Each number here is static, read from the tree and git, with the rows a
//   person reads when it gets worse. ONE implementation (it replaces ratchet.js's three first MEASURES, 2026-12-21). Plain node: git and fs only.
// WHAT:  NUMBERS[name](root, o) -> { value, rows: [{ what, n }], window? }. The 90-day numbers read `git log --since=<from> --until=<to>`; o.to (a date)
//   fixes the window (default: today); a shallow clone has no 90 days of history -> { value: null, why } (never 0).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const git = (root, args) => cp.execFileSync('git', ['-C', root].concat(args), { encoding: 'utf8', maxBuffer: 1 << 29 });
const tracked = root => git(root, ['ls-files']).split('\n').filter(Boolean);
const VENDOR_DIR = /(?:^|\/)(?:lib|sqljs|pdfwriter)\//, NOT_VENDOR = /(?:^|\/)(?:node_modules|sandbox)\//;
/** vendored(): tracked files under a lib/, sqljs/ or pdfwriter/ folder (not node_modules, not sandbox/), grouped by their path UNDER that folder
 *  (`planegcs/index.js`, `three.core.min.js`): two libraries that both have an index.js are not two versions of one (measured 2026-12-21: grouping by
 *  base name alone counted 7, four of them README / LICENSE / SOURCE.txt / index.js of different libraries). Docs files are not library code. */
const DOC = /(?:^|\/)(?:README[^/]*|LICENSE[^/]*|NOTICE[^/]*|[^/]*\.(?:md|txt))$/i;
function vendored(root, files) {
  const by = new Map();
  for (const f of files || tracked(root)) { if (!VENDOR_DIR.test(f) || NOT_VENDOR.test(f) || DOC.test(f)) continue; const m = /(?:^|\/)(?:lib|sqljs|pdfwriter)\/(.*)$/.exec(f), b = m[1].replace(/^[^/]*?-\d+(?:\.\d+)*\//, '');
    if (!by.has(b)) by.set(b, []); by.get(b).push(f); }
  return by;
}
/** The project's own app code: tracked *.js under viewer/ modeller/ erp/ common/ capex/, not in a tests/ or lib/ folder, not *.min.js, and not a
 *  copy of a vendored file (its base name is a vendored() name). */
function own(root, files) {
  files = files || tracked(root); const v = new Set([...vendored(root, files).keys()].filter(k => !k.includes('/')));   // a top-level vendored file copied outside lib/
  return files.filter(f => /^(viewer|modeller|erp|common|capex)\//.test(f) && /\.js$/.test(f) && !/(?:^|\/)(?:tests|lib)\//.test(f) && !/\.min\.js$/.test(f) && !v.has(path.basename(f)));
}
const lines = (root, f) => { try { const t = fs.readFileSync(path.join(root, f), 'utf8'); let n = 0; for (let i = 0; i < t.length; i++) if (t.charCodeAt(i) === 10) n++; return n; } catch (e) { return 0; } };
const sha = (root, f) => { try { return crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex'); } catch (e) { return null; } };
const size = (root, f) => { try { return fs.statSync(path.join(root, f)).size; } catch (e) { return 0; } };
const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');   // LOCAL dates: git reads --since / --until in local time
/** The 90-day window and its commits: [{ files: [...] }]. null + why on a shallow clone or a window with no commit. */
function windowLog(root, o) {
  o = o || {};
  let shallow = 'false'; try { shallow = git(root, ['rev-parse', '--is-shallow-repository']).trim(); } catch (e) { /* old git */ }
  if (shallow === 'true') return { why: 'a shallow clone: no 90 days of history here (CI checks out fetch-depth 1)' };
  const to = o.to ? (([y, m, d]) => new Date(y, m - 1, d, 23, 59, 59))(o.to.split('-').map(Number)) : new Date(), from = new Date(to.getTime() - 90 * 864e5), ref = o.ref || (refExists(root, 'origin/main') ? 'origin/main' : 'HEAD');
  const text = git(root, ['log', ref, '--no-merges', '--name-only', '--format=@@%H', '--since=' + day(from)].concat(o.to ? ['--until=' + day(to) + 'T23:59:59'] : []));
  const commits = text.split('@@').slice(1).map(c => ({ files: [...new Set(c.split('\n').slice(1).filter(Boolean))] }));
  if (!commits.length) return { why: 'no commit in the window ' + day(from) + ' to ' + day(to) + ' on ' + ref };
  return { commits, window: day(from) + '..' + day(to), ref };
}
function refExists(root, r) { try { git(root, ['rev-parse', '--verify', '--quiet', r]); return true; } catch (e) { return false; } }
const NUMBERS = {
  own_files_over_2000_lines(root) {
    const rows = own(root).map(f => ({ what: f + ' ' + lines(root, f) + ' lines', n: lines(root, f) })).filter(r => r.n > 2000).sort((a, b) => b.n - a.n);
    return { value: rows.length, rows };
  },
  longest_own_file_lines(root) {
    const rows = own(root).map(f => ({ what: f, n: lines(root, f) })).sort((a, b) => b.n - a.n).slice(0, 5).map(r => ({ what: r.what + ' ' + r.n + ' lines', n: r.n }));
    return { value: rows.length ? rows[0].n : 0, rows };
  },
  vendored_names_with_two_versions(root) {
    const rows = [];
    for (const [name, files] of vendored(root)) { if (files.length < 2) continue; const h = files.map(f => sha(root, f)); if (new Set(h).size > 1) rows.push({ what: name + ': ' + files.map((f, i) => f + ' ' + String(h[i]).slice(0, 8)).join(' · '), n: new Set(h).size }); }
    return { value: rows.length, rows };
  },
  vendored_duplicate_bytes(root) {
    const rows = [];
    for (const [name, files] of vendored(root)) { if (files.length < 2) continue; const h = files.map(f => sha(root, f)); if (new Set(h).size !== 1) continue;
      const b = size(root, files[0]) * (files.length - 1); rows.push({ what: name + ' ×' + files.length + ' (' + b + ' bytes repeated): ' + files.join(' · '), n: b }); }
    rows.sort((a, b) => b.n - a.n); return { value: rows.reduce((s, r) => s + r.n, 0), rows };
  },
  cochanged_pairs(root, o) {
    const w = windowLog(root, o); if (!w.commits) return { value: null, rows: [], why: w.why };
    const mine = new Set(own(root)), APP = f => mine.has(f) && !/(?:^|\/)sw\.js$/.test(f);
    const n = new Map(), co = new Map();
    for (const c of w.commits) { const u = c.files.filter(APP).sort(); if (u.length > 30) continue; u.forEach(f => n.set(f, (n.get(f) || 0) + 1));
      for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) { const k = u[i] + '|' + u[j]; co.set(k, (co.get(k) || 0) + 1); } }
    const rows = [];
    for (const [k, c] of co) { const [a, b] = k.split('|'), na = n.get(a), nb = n.get(b); if (c >= 5 && c > na / 2 && c > nb / 2) rows.push({ what: a + ' + ' + b + ': together ' + c + ' times (' + na + ' / ' + nb + ' commits)', n: c }); }
    rows.sort((x, y) => y.n - x.n || (x.what < y.what ? -1 : 1)); return { value: rows.length, rows, window: w.window };
  },
  files_per_commit_p90(root, o) {
    const w = windowLog(root, o); if (!w.commits) return { value: null, rows: [], why: w.why };
    const s = w.commits.map(c => c.files.length).sort((a, b) => a - b), at = p => s[Math.max(0, Math.ceil(p * s.length) - 1)];
    return { value: at(0.9), rows: [{ what: 'commits=' + s.length + ' median=' + at(0.5) + ' p90=' + at(0.9) + ' max=' + s[s.length - 1], n: at(0.9) }], window: w.window };
  },
  sw_commit_share_pct(root, o) {
    const w = windowLog(root, o); if (!w.commits) return { value: null, rows: [], why: w.why };
    const t = w.commits.filter(c => c.files.some(f => /(?:^|\/)sw\.js$/.test(f))).length;
    return { value: Math.round(100 * t / w.commits.length), rows: [{ what: t + ' of ' + w.commits.length + ' commits touch a sw.js', n: t }], window: w.window };
  },
};
module.exports = { NUMBERS, own, vendored, windowLog, tracked };
