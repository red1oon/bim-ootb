#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SITE-LINES. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-IMPORT-DRAW (Viewer side). Read the § log after EVERY run.
// ISSUE IT EXPOSES: a site drawing's lines sit in the model database (element_curves) but nothing drew them. Is each piece of each line drawn, where it stands, in its colour, and nothing for a model without them?
//   SL1 two lines in one row (3 points, 2 points): 3 pieces, none joining the two lines, at A.ifc2three's places   SL2 one draw group a colour an element, the colour kept
//   SL3 no table: nothing drawn, NO-OP said   SL4 drawn twice: one group in the scene (a merge draws again)   SL5 streaming.js asks for the table before it loads the module   SL6 black ink is light on a dark canvas, black on a light one, and the stated colour is kept
// WHAT IT IS NOT: a browser run: the shipped module with a small stand-in for THREE and the database. usage: node viewer/tests/witness_site_lines.js
'use strict';
const fs = require('fs'), path = require('path'), S = require('../site_lines.js'), fails = [], claim = (n, ok) => { if (!ok) fails.push(n); return ok ? 'PASS' : 'FAIL'; };
class Group { constructor() { this.children = []; } add(c) { this.children.push(c); } }
const T = { Group, BufferGeometry: class { setAttribute(n, a) { this[n] = a; } dispose() {} }, BufferAttribute: class { constructor(a) { this.array = a; } }, LineBasicMaterial: class { constructor(o) { Object.assign(this, o); } dispose() {} }, LineSegments: class { constructor(g, m) { this.geometry = g; this.material = m; } } };
const blob = a => { const f = new Float32Array(a), pad = new Uint8Array(f.byteLength + 3); pad.set(new Uint8Array(f.buffer), 3); return pad.subarray(3); };   // an odd start, as sql.js may hand it over
const N = NaN, page = rows => { const sc = { children: [], add(x) { this.children.push(x); }, remove(x) { this.children = this.children.filter(c => c !== x); } }; return { scene: sc, db: { exec() { if (!rows) throw new Error('no such table'); return rows.length ? [{ values: rows }] : []; } }, ifc2three: (x, y, z) => ({ x: x - 100, y: z, z: -(y - 50) }) }; };
const log = console.log, said = []; console.log = s => { said.push(String(s)); log('  ' + s); };
const A = page([['g1', '255,128,0', 2, blob([100, 50, 0, 101, 50, 0, 101, 52, 0, N, N, N, 110, 60, 0, 111, 60, 0])], ['g1', '0,0,0', 1, blob([100, 50, 0, 100, 51, 0])]]);
const r = S.install(A, T), g = A.scene.children[0], p = Array.from(g.children[0].geometry.position.array);
log(`§W_SITE_LINES_SL1 pieces=${p.length / 6} ends=${p.map(v => +v.toFixed(3) + 0).join(',')} → ${claim('SL1', p.map(v => v + 0).join() === [0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, -2, 10, 0, -10, 11, 0, -10].join())}`);
log(`§W_SITE_LINES_SL2 groups=${g.children.length} colours=${g.children.map(c => c.material.color.toString(16).padStart(6, '0'))} lines=${r.lines} → ${claim('SL2', g.children.length === 2 && g.children[0].material.color === 0xff8000 && g.children[1].material.color === 0 && r.lines === 3)}`);
said.length = 0; const B = page(null), b = S.install(B, T); log(`§W_SITE_LINES_SL3 no table: groups=${B.scene.children.length} → ${claim('SL3', !B.scene.children.length && b.rows === 0 && /NO-OP/.test(said.join()))}`);
S.draw(A, T); log(`§W_SITE_LINES_SL4 drawn again: groups in the scene=${A.scene.children.length} ; hidden and shown=${A.siteLinesShow(false) && A._siteLines.visible === false && A.siteLinesShow(true) && A._siteLines.visible} → ${claim('SL4', A.scene.children.length === 1 && A._siteLines.visible === true)}`);
{ const hexOf = bg => { const Q = page([['g1', '0,0,0', 1, blob([100, 50, 0, 101, 50, 0])], ['g1', '255,128,0', 1, blob([100, 50, 0, 101, 50, 0])]]); Q.scene.background = bg == null ? null : { isColor: true, getHex: () => bg }; S.install(Q, T); return Q.scene.children[0].children.map(c => c.material.color.toString(16).padStart(6, '0') + '|' + c.userData.rgb).join(' '); }, dark = hexOf(0x14161c), light = hexOf(0xffffff), none = hexOf(null);
  log(`§W_SITE_LINES_SL6 on a dark canvas ${dark} ; on a light one ${light} ; none stated ${none} → ${claim('SL6', dark === 'c8ccd4|0,0,0 ff8000|255,128,0' && light === '000000|0,0,0 ff8000|255,128,0' && none === light)}`); }
const st = fs.readFileSync(path.join(__dirname, '..', 'streaming.js'), 'utf8'), i = st.indexOf("name='element_curves'"), j = st.indexOf("'site_lines.js?v="); log(`§W_SITE_LINES_SL5 the table is asked for before the module is loaded=${i > 0 && j > i} → ${claim('SL5', i > 0 && j > i)}`);
log(`§W_SITE_LINES verdict=${fails.length ? 'FAIL ' + fails.join(',') : 'PASS'}`); process.exit(fails.length ? 1 : 0);
