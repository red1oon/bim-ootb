#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-LANDING-ERP-DIRECT. READ THE LOG: every verdict is a §LERP line; the exit code is not the evidence.
// THE ISSUE (owner, 2026-12-01): "should disconnect glassbowl as it was early experimental lens. Make landing page ERP icon goes direct to idempiere.html to bypass those two
//   early prototypes and leave them archived in Github, in case may play around with them later." Before: the landing ERP icon opened erp/erp.html (the bubbles prototype), whose
//   pill bar opens the Glassbowl and Gravity concept views. This witness proves or disproves:
//   L1 the landing's ERP launcher opens erp/idempiere.html (and no longer erp/erp.html);
//   L2 the page it opens does not navigate to either prototype: no href / location / window.open / pill "nav" to glassbowl.html, glassbowl_gravity.html or erp.html in
//      erp/idempiere.html, erp/idmp_pills.js, erp/pills_idmp.json (comments that mention them are not navigation);
//   L3 the prototypes are ARCHIVED, not deleted: erp/erp.html, erp/glassbowl.html, erp/glassbowl_gravity.html are still tracked files.
//   CONTROL: L1 run on index.html as it was at origin/main before the change must say FAIL (the check can fail). INCONCLUSIVE when nothing was judged.
// Command: node erp/tests/witness_landing_erp_direct.js
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); let judged = 0, failed = 0;
const check = (k, rule, ok, info) => { judged++; if (!ok) failed++; console.log('  §LERP-CHECK key=' + k + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info))); };
const launcher = (src) => { const m = /\{\s*id:'erp',[^\n]*?go\('([^']+)'\)/.exec(src); return m ? m[1] : null; };
const NAV = /(?:href\s*=\s*|location(?:\.href)?\s*=\s*|\.open\(\s*|"nav"\s*:\s*)['"][^'"]*\b(glassbowl(?:_gravity)?\.html|erp\.html)\b/g;
const navHits = (f) => { const s = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, ''); const out = []; let m; while ((m = NAV.exec(s))) out.push(m[1]); return out; };
const t = launcher(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
check('L1', 'the landing ERP launcher opens erp/idempiere.html', t === 'erp/idempiere.html', t);
const files = ['erp/idempiere.html', 'erp/idmp_pills.js', 'erp/pills_idmp.json'], hits = {};
files.forEach(f => { const h = navHits(f); if (h.length) hits[f] = h; });
check('L2', 'the opened page navigates to no prototype (' + files.length + ' files: no href / location / open / pill nav to glassbowl*.html or erp.html)', !Object.keys(hits).length, hits);
const tracked = cp.execSync('git ls-files erp/erp.html erp/glassbowl.html erp/glassbowl_gravity.html', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
check('L3', 'the prototypes stay in the repo, archived (3 of 3 still tracked)', tracked.length === 3, tracked);
let before = null; try { before = launcher(cp.execSync('git show origin/main:index.html', { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })); } catch (e) { before = 'unreadable'; }
const ctl = before !== 'erp/idempiere.html';
console.log('§LERP-CONTROL origin/main index.html launcher=' + before + ' -> L1 would say ' + (ctl ? 'FAIL (the check can fail)' : 'OK (main already has the change; control not applicable)'));
const v = !judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS';
console.log('§LERP-VERDICT ' + v + ' judged=' + judged + ' failed=' + failed); process.exit(v === 'PASS' ? 0 : 1);
