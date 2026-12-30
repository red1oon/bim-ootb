// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — SPEC: bim-compiler prompts/CODE_ARCHITECTURE_DESIGN.md Part E, "E1 BUILD SPEC" (owner E-1: one `PROVES:` line).
// Reads the `PROVES:` line(s) of a witness's leading comment block:  // PROVES: viewer/db_resolve.js R1-R4, viewer/scene.js
// A comma splits the line into files: a sentence after a path must hold none. commaIn(text) says so, for the tools that write such a line and the ones that read it.
// Returns [{file, rules}] (rules = the words after the path, may be empty). Only the header counts: a PROVES: later in the file is code or data.
'use strict';
/** A witness's leading comment block, one comment after the other: the ONE reader of a witness header. */
function headerOf(src) {
  let s = String(src).replace(/^#![^\n]*\n/, ''), head = '';
  for (;;) { const m = /^\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/.exec(s); if (!m) break; head += m[1] + '\n'; s = s.slice(m[0].length); if (head.length > 20000) break; }
  return head;
}
function provesOf(src) {
  const head = headerOf(src), out = [];
  for (const m of head.matchAll(/(?:^|\n)\s*(?:\/\/|\*)?\s*PROVES:\s*([^\n]+)/g))
    for (const part of m[1].replace(/\*\/\s*$/, '').split(',')) { const w = part.trim().split(/\s+/).filter(Boolean); if (w.length) out.push({ file: w[0], rules: w.slice(1) }); }
  return out;
}
/** Is this piece of a PROVES: line words, not a file? Then a comma in a sentence split it. -> the reason, or '' */
const looksLikeFile = w => /[\/]/.test(w) || /\.\w{1,5}$/.test(w);
const commaIn = text => String(text).includes(',') ? 'a comma in a PROVES: line starts the next file ("' + String(text).split(',')[1].trim().slice(0, 40) + '" would be read as one): write the sentence without a comma' : '';
/** Every witness name (`W-GRID-DRAG`) in a text, with its offset. Not a name: a pattern (`W-STR-*`, `W-BUG-<n>`), and a mark with no letter (a door's `W-01`). */
const namesIn = text => [...String(text).matchAll(/(?<![A-Za-z0-9_-])W-[A-Z0-9][A-Za-z0-9]*(?:[-_][A-Za-z0-9]+)*(?![A-Za-z0-9_]|[-_][A-Za-z0-9*<{$]|\*)/g)].map(m => ({ name: m[0], at: m.index })).filter(x => /[A-Za-z]/.test(x.name.slice(2)));
/**
 * The names in a witness's header (JASAD T4). `leading`: the first name, when only the usual opening words stand before it on its line
 * (⚠ DO NOT REMOVE, WITNESS, Scope:, the file's own name), or the word `witness` / `witness id:` right before it, or the line opens with `Proves`; and the names listed straight after it (A / B, A + B). `mentioned`: every other one: that a
 * header speaks of a name does not make it the name's witness ("supersedes W-X"), so the caller asks for more proof.
 */
function declaresOf(src) {
  const head = headerOf(src), all = namesIn(head), leading = [];
  if (all.length) {
    const raw = head.slice(head.lastIndexOf('\n', all[0].at - 1) + 1, all[0].at), said = /witness(?:es)?(?:\s+id)?\s*:?\s*$/i.test(raw) || /^[\s/*]*proves\b/i.test(raw);
    const before = raw.replace(/[\w./-]+\.m?js\b/g, '').replace(/DO NOT REMOVE|§?\bwitness(?:es)?\b|\bscope\b|§/gi, '');
    if (said || !/[\p{L}\p{N}]/u.test(before)) { leading.push(all[0].name);
      for (let i = 1; i < all.length && /^\s*(?:[\/+,&·]|and)\s*$/.test(head.slice(all[i - 1].at + all[i - 1].name.length, all[i].at)); i++) leading.push(all[i].name); }
  }
  return { leading, mentioned: [...new Set(all.map(x => x.name))].filter(n => !leading.includes(n)) };
}
module.exports = { provesOf, commaIn, looksLikeFile, headerOf, namesIn, declaresOf };
