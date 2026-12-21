// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-BEACON-HOST-GATE. Proves/disproves: BIMCompiler#98 "the GoatCounter beacon loads for every visitor, including every
// self-hosted copy". Reads the real injector out of index.html, runs it against a stub DOM for several hosts and counts the <script> it appends.
// Read the log: §BEACON lines. Prints INCONCLUSIVE (never PASS) if the injector is not found in the page.
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>(\(function\(\)\{\s*if\(location\.hostname!==[\s\S]*?\}\)\(\);)<\/script>/);
const ig = html.match(/<script>(if\(new URLSearchParams\(location\.search\)\.has\('ignore-me'\)\)[^<]*)<\/script>/);
// the page may carry the tag only as an INERT text/plain placeholder (a browser never fetches it); any executable one is a failure
const liveTags = (html.match(/<script[^>]*data-goatcounter[^>]*>/g) || []).filter(t => !/type="text\/plain"/.test(t));
if ((!m || !ig) && liveTags.length) { console.log('§BEACON_VERDICT FAIL an executable goatcounter tag is in index.html and no host gate: ' + liveTags[0].slice(0, 80)); process.exit(1); }
if (!m || !ig) { console.log('§BEACON_VERDICT INCONCLUSIVE injector not found in index.html'); process.exit(2); }
function run(hostname, search) {
  const appended = [], store = {};
  const tag = { dataset: { goatcounter: 'https://red1oon.goatcounter.com/count' }, getAttribute: () => '//gc.zgo.at/count.js' };
  const document = { createElement: () => ({ dataset: {} }), querySelector: () => tag, head: { appendChild: e => appended.push(e) } };
  const location = { hostname, search: search || '' };
  const localStorage = { setItem: (k, v) => { store[k] = v; } };
  new Function('document', 'location', 'localStorage', 'URLSearchParams', ig[1] + ';' + m[1])(document, location, localStorage, URLSearchParams);
  return { n: appended.length, src: appended[0] && appended[0].src, store };
}
const cases = [['red1oon.github.io', '', 1], ['localhost', '', 0], ['127.0.0.1', '', 0], ['example.org', '', 0], ['someone.github.io', '', 0], ['red1oon.github.io.evil.example', '', 0]];
let fails = 0;
for (const [h, q, want] of cases) { const r = run(h, q); const ok = r.n === want; if (!ok) fails++; console.log(`§BEACON host=${h} appended=${r.n} want=${want} ${ok ? 'ok' : 'FAIL'}`); }
const igr = run('localhost', '?ignore-me'); const okIg = igr.store['goatcounter-ignore'] === 't'; if (!okIg) fails++;
console.log(`§BEACON ignore-me opt-out kept: ${okIg ? 'ok' : 'FAIL'}`);
if (liveTags.length) { fails++; console.log('§BEACON FAIL an executable <script data-goatcounter> tag is in index.html: ' + liveTags[0]); }
else console.log('§BEACON no executable goatcounter tag in index.html (inert placeholder only)');
console.log(`§BEACON_VERDICT ${fails ? 'FAIL' : 'PASS'} cases=${cases.length + 2}`);
process.exit(fails ? 1 : 0);
