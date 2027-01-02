#!/usr/bin/env node
// ⚠ DO NOT REMOVE — WITNESS W-BETA-V1 (bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS; docs/BetaCheckSheet.md row V1). Read the log after every run.
// ISSUE it proves or disproves: "Open the Terminal building: the status reads 48,388 elements" had no automatic check, so nobody knew whether a first
//   visitor of the released site gets the model the guide describes. FAIL = another count, another name, or a database holding another number of elements.
// Expected values are the guide's own (docs/AskFirstSteps.md step 1: "DONE — TerminalMerged 48,388 elements (of 48,428 …)"), not read from the app.
// The steps are a person's: front door → red pill → Buildings / IFC → click Terminal. Red control: the status one element short must be refused.
// PROVES: viewer/streaming.js, index.html
// MEASURED 2026-12-31: Terminal does not finish in software drawing in useful time (21 % after 205 s on 7 processors, slowing). Since 2027-01-02 the renderer draws nothing here:
//   what is judged is loaded and counted all the same. What a person SEES of Terminal is not judged by this file.
// Run: LIVE_URL=1 env -u DBUS_SESSION_BUS_ADDRESS node viewer/tests/witness_beta_v1_terminal.js     (without LIVE_URL: this tree; cap it: CPUQuota=300%)
'use strict';
const { start, verdict } = require('./beta_front_door');
const { Witness } = require('../../witness_kit/contract');
const WANT = { name: 'TerminalMerged', shown: '48,388', held: 48428 };

(async () => {
  const b = await start('witness_beta_v1_terminal');
  let res = null, status = '';
  try {
    await b.openHub();
    await b.page.waitForSelector('.hub-card[data-bld="Terminal"]', { visible: true, timeout: 60000 });
    const card = await b.page.$('.hub-card[data-bld="Terminal"]');
    await card.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const opened = b.nextViewer(); await card.click();
    const viewer = await opened;
    // Software rendering draws Terminal at seconds per frame: the front door's tab is closed (it animates) and the window is a small one, as a user's may be.
    const [w, h] = String(process.env.V1_VIEW || '800x600').split('x').map(Number);
    await b.page.close(); await viewer.setViewport({ width: w, height: h });
    // it reads the status line and the database, not a picture: the renderer draws nothing (as witness_kit/no_drawing.js, for a window already open)
    await viewer.evaluate(() => { const t = setInterval(() => { const r = window.APP && window.APP.renderer; if (!r) return; clearInterval(t); r.render = () => {}; console.log('§W_NO_DRAWING on'); }, 10); });
    b.log('§BETA_V1_OPEN url=' + viewer.url() + ' window=' + w + 'x' + h);
    status = await b.done(viewer);
    const held = await viewer.evaluate(() => Number(window.APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]));
    res = Witness('BETA_V1')
      .population(() => [{ status, held }])
      .schema({ type: 'object', required: ['status', 'held'], properties: { status: { type: 'string' }, held: { type: 'integer', minimum: 1 } } })
      .invariant('the status line reads ' + WANT.name + ' ' + WANT.shown + ' elements', rs => rs.every(r => r.status.startsWith('DONE — ' + WANT.name + ' ' + WANT.shown + ' elements')))
      .invariant('the opened database holds ' + WANT.held + ' elements', rs => rs.every(r => r.held === WANT.held))
      .redControl(rs => rs.map(r => Object.assign({}, r, { status: r.status.replace(WANT.shown, '48,387') })))
      .run(b.log);
    b.log('§BETA_V1_READ held=' + held + ' status="' + status + '"');
  } catch (e) { b.log('§BETA_V1_HARNESS ' + (e && e.message)); }
  verdict('BETA_V1', b, res, 'status="' + status + '"');
  await b.end();
})();
