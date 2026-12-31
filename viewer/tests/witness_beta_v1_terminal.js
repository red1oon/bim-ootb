#!/usr/bin/env node
// ⚠ DO NOT REMOVE — WITNESS W-BETA-V1 (bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS; docs/BetaCheckSheet.md row V1). Read the log after every run.
// ISSUE it proves or disproves: "Open the Terminal building: the status reads 48,384 elements" had no automatic check, so nobody knew whether a first
//   visitor of the released site gets the model the guide describes. FAIL = another count, another name, or a database holding another number of elements.
// Expected values are the guide's own (docs/AskFirstSteps.md step 1: "DONE — TerminalMerged 48,384 elements (of 48,428 …)"), not read from the app.
// The steps are a person's: front door → red pill → Buildings / IFC → click Terminal. Red control: the status one element short must be refused.
// PROVES: viewer/streaming.js, index.html
// Run: LIVE_URL=1 env -u DBUS_SESSION_BUS_ADDRESS node viewer/tests/witness_beta_v1_terminal.js     (without LIVE_URL: this tree)
'use strict';
const { start, verdict } = require('./beta_front_door');
const { Witness } = require('../../witness_kit/contract');
const WANT = { name: 'TerminalMerged', shown: '48,384', held: 48428 };

(async () => {
  const b = await start('witness_beta_v1_terminal');
  let res = null, status = '';
  try {
    await b.openHub();
    await b.page.waitForSelector('.hub-card[data-bld="Terminal"]', { visible: true, timeout: 60000 });
    const card = await b.page.$('.hub-card[data-bld="Terminal"]');
    await card.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const opened = b.nextViewer(); await card.click();
    const viewer = await opened; await viewer.setViewport({ width: 1280, height: 800 });
    b.log('§BETA_V1_OPEN url=' + viewer.url());
    status = await b.done(viewer);
    const held = await viewer.evaluate(() => Number(window.APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]));
    res = Witness('BETA_V1')
      .population(() => [{ status, held }])
      .schema({ type: 'object', required: ['status', 'held'], properties: { status: { type: 'string' }, held: { type: 'integer', minimum: 1 } } })
      .invariant('the status line reads ' + WANT.name + ' ' + WANT.shown + ' elements', rs => rs.every(r => r.status.startsWith('DONE — ' + WANT.name + ' ' + WANT.shown + ' elements')))
      .invariant('the opened database holds ' + WANT.held + ' elements', rs => rs.every(r => r.held === WANT.held))
      .redControl(rs => rs.map(r => Object.assign({}, r, { status: r.status.replace(WANT.shown, '48,383') })))
      .run(b.log);
    b.log('§BETA_V1_READ held=' + held + ' status="' + status + '"');
  } catch (e) { b.log('§BETA_V1_HARNESS ' + (e && e.message)); }
  verdict('BETA_V1', b, res, 'status="' + status + '"');
  await b.end();
})();
