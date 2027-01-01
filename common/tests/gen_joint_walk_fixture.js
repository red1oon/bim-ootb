// Cuts a piece out of the ends file tools/cabling/ends_from_ifc.py makes: every part that has an end inside a window. A joint to a part outside it is dropped, so that end is open.
// usage: node gen_joint_walk_fixture.js <ends.json.gz> <out.json.gz> <parts wanted>      Spec: bim-compiler prompts/datacentre_cabling.md §B2
'use strict';
const fs = require('fs'), zlib = require('zlib');
const [src, out, want] = process.argv.slice(2), raw = fs.readFileSync(src);
const m = JSON.parse(src.endsWith('.gz') ? zlib.gunzipSync(raw) : raw);
const xs = m.ends.map((e) => e.p[0]).sort((a, b) => a - b), keep = new Set();
let lo = xs[Math.floor(xs.length * 0.4)], hi = lo;
while (keep.size < +want && hi < xs[xs.length - 1]) { hi += 1; m.ends.forEach((e) => { if (e.p[0] >= lo && e.p[0] < hi) keep.add(e.part); }); }
const part = new Map([...keep].sort((a, b) => a - b).map((p, i) => [p, i])), id = new Map();
const ends = m.ends.filter((e) => keep.has(e.part)).map((e, i) => { id.set(e.id, i); return { id: i, part: part.get(e.part), p: e.p, o: e.o }; });
const d = { ends, joints: m.joints.filter((j) => id.has(j[0]) && id.has(j[1])).map((j) => j.map((x) => id.get(x))), sides: m.sides.filter((s) => keep.has(s.part)).map((s) => Object.assign({}, s, { part: part.get(s.part) })) };
fs.writeFileSync(out, zlib.gzipSync(JSON.stringify(d), { level: 9 }));
console.log(`§JW_FIXTURE parts=${part.size} ends=${ends.length} joints=${d.joints.length} sides=${d.sides.length} bytes=${fs.statSync(out).size}`);
