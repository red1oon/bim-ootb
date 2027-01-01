// SPDX-License-Identifier: MIT
// noDrawing(page): the page's 3D renderer draws nothing from here on; its scene, camera, clicks and texts work as ever.
// WHY: without a graphics card every picture of a large model takes seconds, all processors, and every click waits for it. W-CABLE-READ on a model of 21,284 parts: no verdict after 10 minutes, 46 of 46 in 37 s with this.
// USE: before page.goto, in a witness that reads VALUES from the page's own objects. NOT in one that reads pixels, frame times or what the graphics card answers. The page says it once in its log: §W_NO_DRAWING on.
// Spec: bim-compiler prompts/datacentre_cabling.md (START HERE, traps). Used by viewer/tests/witness_cable_read.js (its large file only), witness_zoom_line.js, witness_cable_erp.js.
'use strict';
const noDrawing = (page) => page.addInitScript(() => { const t = setInterval(() => { const r = window.APP && window.APP.renderer; if (!r) return; clearInterval(t); r.render = () => {}; console.log('§W_NO_DRAWING on'); }, 10); });
module.exports = { noDrawing };
