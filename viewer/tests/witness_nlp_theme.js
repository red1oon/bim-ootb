// ⚠ DO NOT REMOVE — WITNESS W-NLP-THEME / G15 (2026-12-04, prompts/NLP_GUIDED_CATEGORIES.md §G15). READ viewer/tests/witness_nlp_theme.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "the NL surfaces (answer toast incl. the cost answer, bar, chips, dropdown) are on the app's one panel theme — no filled status slabs, no red close
//   block, one chip style — and file text in the answer table never becomes markup". Owner 2026-12-04: "the cost box is rather old looking, out of theme with the rest".
//   This is a STATIC witness of the source; the visual proof is the browser screenshot (a log is not visual proof).
//   T1 the toast carries .bim-panel; bar / chips / band carry .nlp-glass        T2 none of the old slab colours or the red close remains
//   T3 every table cell + header goes through _esc, and _esc escapes < > & "      T4 one chip style: every chip builder sets className 'nlp-chip' and none sets its own colours
//   T5 the status survives as an accent: ok → green, warn → amber, info → sky
//   RED CONTROL MUT: the old green slab put back into showToast → T2 must FAIL, else INCONCLUSIVE.
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.resolve(__dirname, '../nlp.js'), 'utf8');
let fail = 0, pass = 0;
const ok = (id, c, m) => { if (c) { pass++; console.log('PASS ' + id + ' ' + m); } else { fail++; console.log('FAIL ' + id + ' ' + m); } };
const OLD = ['rgba(20,60,20', 'rgba(80,60,10', 'rgba(20,40,60', '#c33', "background:#3a2a00", "background:#444", "background:#333", "background:#1b1b1b"];
const t2 = src => OLD.filter(o => src.indexOf(o) >= 0);
const toast = src => (src.match(/function showToast\(summary, data, type\) \{[\s\S]*?\n  \}\n/) || [''])[0];
ok('T1', /_toast\.className = 'bim-panel'/.test(SRC) && ["bar.className = 'nlp-glass'", "chips.className = 'nlp-glass'", "band.className = 'nlp-glass'"].every(x => SRC.indexOf(x) >= 0), 'toast = .bim-panel; bar, chips, band = .nlp-glass');
{ const left = t2(SRC); ok('T2', left.length === 0, 'no old slab colour / red close left' + (left.length ? ' — found: ' + left.join(', ') : '')); }
{ const tb = toast(SRC), cells = (tb.match(/<t[hd][^>]*>\$\{[^}]*\}<\/t[hd]>/g) || []);
  const allEsc = cells.length >= 2 && cells.every(c => /\$\{_esc\(/.test(c));
  const escFn = (SRC.match(/const _esc = v => [^\n]+/) || [''])[0];
  let probe = ''; try { probe = eval('(' + escFn.replace(/^const _esc = /, '').replace(/;\s*\/\/.*$/, '').replace(/;\s*$/, '') + ')')('<img onerror=x>&"'); } catch (e) { probe = 'ERR ' + e.message; }
  ok('T3', allEsc && probe === '&lt;img onerror=x&gt;&amp;&quot;', `${cells.length} table cell templates all use _esc; _esc('<img onerror=x>&"') = ${probe}`); }
{ const builders = (SRC.match(/(\w+)\.className = 'nlp-chip'/g) || []).length, own = /(chip|b)\.style\.cssText = 'background:/.test(SRC);
  ok('T4', builders >= 2 && !own, `${builders} chip builders use .nlp-chip; none sets its own colours`); }
ok('T5', /type === 'ok' \? '#81c784' : type === 'warn' \? '#ffc107' : '#4fc3f7'/.test(SRC), 'status kept as an accent: ok green · warn amber · info sky');
// T6 (§91, bim-ootb prompts/PDF2BIM_VECTOR_PROBE.md): the answer reads as the one line the UAT guide quotes (B3.1): the second currency in brackets, the label after ' — ', both INLINE in the figure line
const t6 = src => { const tb = toast(src); return /f2\.textContent = ' \(' \+ fig2 \+ '\)'/.test(tb) && /const w = document\.createElement\('span'\); w\.className = 'nlp-what'; w\.textContent = ' \\u2014 ' \+ text\.slice\(cut \+ 3\); f\.appendChild\(w\)/.test(tb); };
ok('T6', t6(SRC), "the cost answer keeps '(second currency)' and ' — label' inline: a person reads the guide's B3.1 line");
{ const mut6 = SRC.replace("const w = document.createElement('span'); w.className = 'nlp-what'; w.textContent = ' \\u2014 ' + text.slice(cut + 3); f.appendChild(w);", "const w = document.createElement('div'); w.className = 'nlp-what'; w.textContent = text.slice(cut + 3); _toast.appendChild(w);");
  ok('MUT6', mut6 !== SRC && !t6(mut6), 'the label back on its own block line (the #3690 shape) -> T6 fails'); }
{ const mut = SRC.replace("_toast.className = 'bim-panel';", "_toast.className = 'bim-panel'; _toast.style.background = 'rgba(20,60,20,0.92)';");
  ok('MUT', mut !== SRC && t2(mut).length > 0, 'old green slab put back → T2 fails (' + t2(mut).join(', ') + ')'); }
console.log(`\nW-NLP-THEME ${fail ? 'FAIL' : 'PASS'} ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
