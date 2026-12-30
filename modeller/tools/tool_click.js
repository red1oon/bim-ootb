'use strict';
// # ⚠ DO NOT REMOVE — tool_click.js (prompts/SPEC_REVIT_LENS.md §4d). Read the log after every run.
// The tools of the Modeller stand in six groups, one open at a time. A person who wants Move opens Change first; a test's page.click('#b-move') has to do the same, or it would press nothing.
// `require('../tools/tool_click')` once, at the top of a test: from then on a real click on a tool of a folded group is preceded by a REAL click on its group's button (puppeteer and playwright alike).
// It shows nothing by itself and calls no handler: a group that does not open, or a tool with no group, still fails the test.
const path = require('path');

/** In the page: is this element a tool of a folded group? Then the selector of its group's button. */
const headOf = e => { const b = e && e.closest ? e.closest('#bar button') : null; return b && b.classList.contains('folded') ? '#bar button[data-head="' + b.dataset.group + '"]' : null; };
const opened = h => { const e = document.querySelector(h); return !!e && e.classList.contains('open'); };
const done = '__toolClick';

function puppeteerToo(P) {
  const E = P && P.ElementHandle && P.ElementHandle.prototype; if (!E || E[done]) return; E[done] = true; const real = E.click;
  E.click = async function (o) {
    const h = await this.evaluate(headOf).catch(() => null);
    if (h) { const f = this.frame, head = await f.$(h); await real.call(head); await f.waitForFunction(opened, { timeout: 5000 }, h); }
    return real.call(this, o);
  };
}
function playwrightToo(proto) {
  if (!proto || proto[done]) return; proto[done] = true; const real = proto.click;
  proto.click = async function (sel, o) {
    if (typeof sel === 'string' && /#(b-[a-z0-9]+|header-flag-btn)/.test(sel)) { const h = await this.evaluate(([s, f]) => { const e = document.querySelector(s); return e ? (0, eval)('(' + f + ')')(e) : null; }, [sel, headOf.toString()]).catch(() => null); if (h) { await real.call(this, h); await this.waitForFunction(opened, h, { timeout: 5000 }); } }
    return real.call(this, sel, o);
  };
}
function locatorToo(proto) {
  if (!proto || proto[done]) return; proto[done] = true; const real = proto.click;
  proto.click = async function (o) { const pg = this.page(), h = await this.evaluate(headOf, null, { timeout: 5000 }).catch(() => null); if (h) { await real.call(pg.locator(h)); await pg.waitForFunction(opened, h, { timeout: 5000 }); } return real.call(this, o); };
}
const HOME = process.env.HOME || '', PUP = [path.join(HOME, 'bim-compiler/node_modules/puppeteer'), 'puppeteer'], PW = [process.env.PW, path.join(HOME, 'bim-ootb/tests/node_modules/playwright'), path.join(__dirname, '../../tests/node_modules/playwright'), 'playwright'];
PUP.forEach(p => { try { puppeteerToo(require(p)); } catch (e) { /* not installed there */ } });
const seen = new Set();
PW.filter(Boolean).forEach(p => { let m; try { m = require(p); } catch (e) { return; } if (!m.chromium || seen.has(m)) return; seen.add(m);
  const launch = m.chromium.launch; m.chromium.launch = async function (...a) { const br = await launch.apply(this, a), np = br.newPage; let hooked = false; const hook = pg => { if (!hooked) { hooked = true; playwrightToo(Object.getPrototypeOf(pg)); locatorToo(Object.getPrototypeOf(pg.locator('body'))); } return pg; };
    br.newPage = async (...b) => hook(await np.apply(br, b)); const nc = br.newContext; br.newContext = async (...b) => { const c = await nc.apply(br, b), cp = c.newPage; c.newPage = async (...d) => hook(await cp.apply(c, d)); return c; }; return br; }; });
module.exports = { headOf };
