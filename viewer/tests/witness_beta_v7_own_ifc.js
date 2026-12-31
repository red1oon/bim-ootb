#!/usr/bin/env node
// ⚠ DO NOT REMOVE — WITNESS W-BETA-V7 (bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS; docs/BetaCheckSheet.md row V7). Read the log after every run.
// ISSUE it proves or disproves: "Drop an IFC file of your own: it opens and can be searched" had no check of open THEN search (only of storeys).
//   FAIL = the file does not open, the opened model does not hold the file's doors, or Find does not list them.
// Oracle: the IFCDOOR records counted in the text of the very file that is dropped (this witness reads the file itself; the app never sees the number).
// The steps are a person's: front door → Buildings / IFC → drag the file onto the drop zone (a real browser drag and drop) → in the Viewer press F, type "door".
// Red control: a list one door short must be refused. Env: V7_DUMP (write what the page holds) · V7_IFC (default IFC/SampleHouse_ARC.ifc of this tree).
// PROVES: import_own.js, viewer/nf_panel_search.js
// Run: LIVE_URL=1 env -u DBUS_SESSION_BUS_ADDRESS node viewer/tests/witness_beta_v7_own_ifc.js     (without LIVE_URL: this tree)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { start, verdict } = require('./beta_front_door');
const { Witness } = require('../../witness_kit/contract');

(async () => {
  const b = await start('witness_beta_v7_own_ifc');
  let res = null, extra = '';
  try {
    const file = path.resolve(process.env.V7_IFC || path.join(b.ROOT, 'IFC', 'SampleHouse_ARC.ifc'));
    const bytes = fs.readFileSync(file);
    const doors = (bytes.toString('latin1').match(/=\s*IFCDOOR(STANDARDCASE)?\s*\(/g) || []).length;
    b.log('§BETA_V7_FILE name=' + path.basename(file) + ' bytes=' + bytes.length + ' sha256=' + crypto.createHash('sha256').update(bytes).digest('hex') + ' doorsInFile=' + doors);
    if (!doors) throw new Error('the file holds no IFCDOOR: nothing to search for');
    await b.openHub();
    const zone = await b.page.$('#m-import-zone'); await zone.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const box = await zone.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    const cdp = await b.page.target().createCDPSession(), data = { items: [], files: [file], dragOperationsMask: 1 };
    const opened = b.nextViewer();
    for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', { type, x, y, data });
    b.log('§BETA_V7_DROPPED on #m-import-zone');
    const viewer = await opened; await viewer.setViewport({ width: 1280, height: 800 });
    const status = await b.done(viewer);
    const held = await viewer.evaluate(() => ({ all: Number(window.APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0]),
      doors: Number(window.APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE 'IfcDoor%'")[0].values[0][0]) }));
    if (process.env.V7_DUMP) {   // what the page holds, for a second reader that is not ours: viewer/tests/beta_second_reader.py
      const rows = await viewer.evaluate(() => window.APP.db.exec('SELECT m.guid, m.ifc_class, m.element_name, m.storey, t.center_x, t.center_y, t.center_z, t.bbox_x, t.bbox_y, t.bbox_z, (SELECT COUNT(*) FROM element_instances i WHERE i.guid=m.guid) FROM elements_meta m LEFT JOIN element_transforms t ON t.guid=m.guid')[0].values);
      fs.writeFileSync(process.env.V7_DUMP, JSON.stringify({ file, rows })); b.log('§BETA_V7_DUMP rows=' + rows.length);
    }
    await viewer.bringToFront();
    await viewer.keyboard.press('f');
    await viewer.waitForSelector('#find-name', { visible: true, timeout: 120000 });
    await viewer.click('#find-name');
    await viewer.keyboard.type('door', { delay: 40 });
    await viewer.waitForFunction(() => document.getElementById('find-count').textContent.trim() !== '', { timeout: 120000 });
    await b.sleep(1000);
    const seen = await viewer.evaluate(() => ({ count: document.getElementById('find-count').textContent.trim(),
      rows: Array.from(document.querySelectorAll('#find-results .find-result-item .ri-meta')).map(e => e.textContent) }));
    const listed = seen.rows.filter(t => /^\s*Door\b/i.test(t)).length;
    const found = parseInt(seen.count, 10) || 0;
    extra = 'file=' + path.basename(file) + ' doorsInFile=' + doors + ' doorsHeld=' + held.doors + ' doorsListed=' + listed + ' find="' + seen.count + '" elements=' + held.all;
    b.log('§BETA_V7_READ ' + extra + ' rows=' + JSON.stringify(seen.rows.slice(0, 8)) + ' status="' + status + '"');
    res = Witness('BETA_V7')
      .population(() => [{ inFile: doors, held: held.doors, listed, found, elements: held.all }])
      .schema({ type: 'object', required: ['inFile', 'held', 'listed', 'found', 'elements'], properties: { elements: { type: 'integer', minimum: 1 }, inFile: { type: 'integer', minimum: 1 } } })
      .invariant('the opened model holds every door of the file', rs => rs.every(r => r.held === r.inFile))
      .invariant('Find, typing "door", lists every door of the file', rs => rs.every(r => r.listed === r.inFile && r.found >= r.inFile))
      .redControl(rs => rs.map(r => Object.assign({}, r, { listed: r.listed - 1 })))
      .run(b.log);
  } catch (e) { b.log('§BETA_V7_HARNESS ' + (e && e.message)); }
  verdict('BETA_V7', b, res, extra);
  await b.end();
})();
