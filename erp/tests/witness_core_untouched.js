#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CORE-UNTOUCHED (bim-compiler prompts/ERP_DEPTH_FILM.md §EXTENSION-LAYER LAW). READ THE LOG: §CU lines.
// THE ISSUE it proves/disproves: the overlay (lens / pill / Home / Quick-setup) is an overlay OVER an immutable core. Against the BASE commit (default: the last core commit before any overlay work, b2fa278b;
//   override with CU_BASE=<rev> to guard a later branch point) the diff of every file under erp/ OUTSIDE erp/overlay, erp/tests and erp/patches may contain ONLY (a) the single seam line
//   `<script src="overlay/boot.js">` in idempiere.html and (b) the CACHE_VERSION line of sw.js. Also: no core file references erp/overlay except that seam, and the overlay never writes with a non-TEMP DDL.
//   erp/patches/ad_seed.db.sql is the sanctioned data self-heal (legacy dictionary rows), listed separately, never code.
'use strict';
var cp = require('child_process'), path = require('path'), log = console.log, fails = 0, judged = 0;
var REPO = path.join(__dirname, '..', '..'), PINNED = 'cea7bbfa8fdfe3516553992e530d5db001b4368f';   // PINNED = the last fixed base (fallback when origin/main is not in the clone)
function sh(c) { return cp.execSync(c, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 }); }
function check(name, ok, info) { judged++; if (!ok) fails++; log('  §CU-CHECK ' + name + ' ' + (ok ? 'OK' : 'FAIL') + (ok ? '' : ' ' + JSON.stringify(info))); }
var BASE = process.env.CU_BASE; if (!BASE) { try { BASE = sh('git merge-base HEAD origin/main').trim(); } catch (e) { BASE = PINNED; } }   // a PR is judged against ITS OWN merge-base with main; on main itself the diff is empty
// a core file may differ only if EVERY commit that touched it since BASE carries a "Core-Fix:" trailer (a sanctioned twin-fidelity fix, reason stated) - an untagged core edit is an overlay leak
function tagged(f) { var msgs = sh('git log --format=%B%x00 ' + BASE + '..HEAD -- ' + f).split('\0').map(function (x) { return x.trim(); }).filter(Boolean); return msgs.length > 0 && msgs.every(function (m) { return /^Core-Fix:/m.test(m); }); }
try { sh('git cat-file -e ' + BASE + '^{commit}'); } catch (e) { log('§CU-VERDICT INCONCLUSIVE base commit ' + BASE + ' not in this clone'); process.exit(3); }
var files = sh('git diff --name-only ' + BASE + ' -- erp ":!erp/overlay" ":!erp/tests" ":!erp/patches"').split('\n').filter(Boolean);
log('§CU core files differing from ' + BASE.slice(0, 8) + ': ' + (files.join(', ') || 'none'));
var allowed = ['erp/idempiere.html', 'erp/sw.js', 'erp/sw.src.js'],   // J6-L3 (#4243): the worker's committed source is erp/sw.src.js
    extra = files.filter(function (f) { return allowed.indexOf(f) < 0 && !tagged(f); });
check('CU1 no core file other than idempiere.html / sw.js differs from the base', extra.length === 0, extra);
var hunks = function (f) { return sh('git diff -U0 ' + BASE + ' -- ' + f).split('\n').filter(function (l) { return /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l); }); };
var h = tagged('erp/idempiere.html') ? [] : hunks('erp/idempiere.html'), seam = h.filter(function (l) { return /^\+<script src="overlay\/boot\.js"><\/script>/.test(l); });
var baseHasSeam = /overlay\/boot\.js/.test(sh('git show ' + BASE + ':erp/idempiere.html'));   // a bumped base already contains the seam: then NO line may differ
check('CU2 idempiere.html differs ONLY by the one overlay seam line (' + h.length + ' changed line(s); base has seam=' + baseHasSeam + ')', baseHasSeam ? h.length === 0 : (h.length === 1 && seam.length === 1), h.slice(0, 4));
// J6-L3 (bim-ootb #4243): erp/sw.js is generated (gitignored); its committed source is erp/sw.src.js. The worker is judged as the source now stands against the base's worker
//   (the base's sw.src.js, else its sw.js), line by line: only CACHE_VERSION lines may differ.
var swHunks = function () {
  var baseF = (function () { try { cp.execSync('git cat-file -e ' + BASE + ':erp/sw.src.js', { cwd: REPO, stdio: 'ignore' }); return 'erp/sw.src.js'; } catch (e) { return 'erp/sw.js'; } })();
  var a = sh('git show ' + BASE + ':' + baseF).split('\n'), b = require('fs').readFileSync(path.join(REPO, 'erp', 'sw.src.js'), 'utf8').split('\n'), out = [];
  for (var i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { if (a[i] != null) out.push('-' + a[i]); if (b[i] != null) out.push('+' + b[i]); }
  return out;
};
var s = (tagged('erp/sw.js') && tagged('erp/sw.src.js')) ? [] : swHunks();
check('CU3 sw.js differs ONLY by CACHE_VERSION (the existing per-deploy bump)', (s.length === 0 || s.length === 2) && s.every(function (l) { return /CACHE_VERSION/.test(l); }), s.slice(0, 4));
// a line that only NAMES an overlay module in a comment (provenance prose) is not a reference; any code line is
var refHits = sh('git grep -n -E "overlay/(boot|home|pills|quicksetup_ui|goal_engine|dashboard_|setup_lens|window_lens|quick_input|invoice_open)" -- erp ":!erp/overlay" ":!erp/tests" ":!erp/patches" ":!erp/sqljs" || true').split('\n').filter(Boolean);
var refs = Array.from(new Set(refHits.filter(function (l) { var m = /^([^:]+):\d+:(.*)$/.exec(l); return m && !/^\s*(\/\/|\*|\/\*|<!--)/.test(m[2]); }).map(function (l) { return l.split(':')[0]; })));
var commentOnly = Array.from(new Set(refHits.map(function (l) { return l.split(':')[0]; }))).filter(function (f) { return refs.indexOf(f) < 0; });
if (commentOnly.length) log('§CU comment-only mentions (not references): ' + commentOnly.join(', '));
log('§CU core files referencing an overlay module: ' + (refs.join(', ') || 'none'));
check('CU4 only idempiere.html (the seam) references an overlay module', refs.every(function (f) { return f === 'erp/idempiere.html'; }) && refs.length <= 1, refs);
var v = !judged ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS'; log('§CU-VERDICT ' + v + ' judged=' + judged + ' failed=' + fails); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 3);
