#!/usr/bin/env node
// SPDX-License-Identifier: MIT
//
// # ⚠ DO NOT REMOVE — WITNESS W-VSIX-RELEASE (bim-compiler prompts/JASAD_ROADMAP.md §J6-G3; bim-ootb #4248).
// Read the log after every run: the exit code is not evidence. Verdict line:
//   §VSIX_REL_W packed= zip_ok= manifest_version= workflow_step= red= release= verdict=PASS|FAIL|WAITING|INCONCLUSIVE
// ISSUE THIS PROVES OR DISPROVES: "a GitHub release of this repo carries the Code Facts add-on as a file VS Code installs (code --install-extension),
//   at the version its package.json states".
// CLAIMS, each judged against a side pack.js does not compute:
//   V1 packed           `node devtools/vscode/pack.js --out <tmp>` writes code-facts-<version>.vsix (its own § line names it).
//   V2 zip_ok           the file read with a zip reader written HERE (end record, central directory, local headers, inflate, CRC-32), and with `unzip -t`
//                       when the machine has it: every entry inflates to its size and CRC; it holds extension/package.json and extension/extension.js.
//   V3 manifest_version extension/package.json's version (read from the zip) = the source package.json's (read as plain JSON) = the vsixmanifest Identity's =
//                       the file name's.
//   V4 workflow_step    plain text of release-please.yml and auto-publish-release.yml: the release-please step has `id: release`, and a later step, under
//                       `if: ${{ steps.release.outputs.release_created }}`, runs `node devtools/vscode/pack.js --attach "${{ steps.release.outputs.tag_name }}"`
//                       after a checkout of that tag; and --attach, run here with a stub `gh` first on PATH, uploads exactly the packed path to the tag given.
// RED CONTROLS (each must be DETECTED): R1 a pack with no extension/ folder is refused · R2 a pack whose extension/package.json says another version is
//   refused · R3 a pack with one entry's CRC broken is refused · R4 --attach whose upload fails exits non-zero with verdict=FAIL · R5 release-please.yml without the step (origin/main before it lands) is judged N.
// --release (after a release is cut): the latest release published after the commit that added the step lists code-facts-<version>.vsix. If no such
//   release exists yet the line says release=WAITING and verdict=WAITING, never PASS. Without --release: release=NOT-RUN.
// Command: node devtools/vscode/tests/witness_vsix_release.js [--release]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), zlib = require('zlib');
const ROOT = path.resolve(__dirname, '..', '..', '..'), PACK = path.join(ROOT, 'devtools', 'vscode', 'pack.js'), SRC_PKG = path.join(ROOT, 'devtools', 'vscode', 'code-facts', 'package.json');
const say = s => process.stdout.write(s + '\n');
let fails = 0; const inconclusive = [], C = {};
const claim = (id, ok, info) => { C[id] = !!ok; if (!ok) fails++; say(`  §VSIX_REL_CLAIM id=${id} ok=${ok ? 'Y' : 'N'} ${info}`); return ok; };

// ---- a zip reader written here (not pack.js's writer) -------------------------------------------------------------------------------------------------
const CRCT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t.push(c >>> 0); } return t; })();
const crc = b => { let c = ~0 >>> 0; for (const x of b) c = (CRCT[(c ^ x) & 255] ^ (c >>> 8)) >>> 0; return (~c) >>> 0; };
/** @returns {{ok:boolean, why:string, entries:Map<string,Buffer>}} */
function readZip(buf) {
  const out = { ok: false, why: '', entries: new Map() };
  let e = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) { out.why = 'no end-of-central-directory record'; return out; }
  const n = buf.readUInt16LE(e + 10), size = buf.readUInt32LE(e + 12); let p = buf.readUInt32LE(e + 16);
  if (p + size > e) { out.why = 'central directory runs past its end record'; return out; }
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) { out.why = 'central entry ' + k + ' has no signature'; return out; }
    const method = buf.readUInt16LE(p + 10), want = buf.readUInt32LE(p + 16), csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24);
    const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42), name = buf.slice(p + 46, p + 46 + nl).toString('utf8');
    if (buf.readUInt32LE(lo) !== 0x04034b50) { out.why = name + ': no local header'; return out; }
    const d0 = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.slice(d0, d0 + csize);
    let data; try { data = method === 8 ? zlib.inflateRawSync(raw) : method === 0 ? raw : null; } catch (x) { out.why = name + ': does not inflate'; return out; }
    if (!data) { out.why = name + ': compression method ' + method; return out; }
    if (data.length !== usize || crc(data) !== want) { out.why = name + ': size or CRC-32 wrong'; return out; }
    out.entries.set(name, data); p += 46 + nl + xl + cl;
  }
  out.ok = true; return out;
}
/** WRONG unless the zip reads, holds the extension, and states one version everywhere. */
function judge(file) {
  const buf = fs.readFileSync(file), z = readZip(buf), srcV = JSON.parse(fs.readFileSync(SRC_PKG, 'utf8')).version;
  if (!z.ok) return { ok: false, why: z.why };
  const pj = z.entries.get('extension/package.json'), mf = z.entries.get('extension.vsixmanifest');
  if (!pj || !z.entries.has('extension/extension.js')) return { ok: false, why: 'no extension/package.json or extension/extension.js (entries: ' + [...z.entries.keys()].slice(0, 4).join(',') + ')' };
  let v; try { v = JSON.parse(pj.toString('utf8')).version; } catch (x) { return { ok: false, why: 'extension/package.json is not JSON' }; }
  const mv = mf ? (/<Identity [^>]*Version="([^"]+)"/.exec(mf.toString('utf8')) || [])[1] : null, fv = (/-([0-9][^-]*)\.vsix$/.exec(path.basename(file)) || [])[1];
  const ok = v === srcV && mv === srcV && fv === srcV;
  return { ok, why: ok ? '' : `versions zip=${v} manifest=${mv} file=${fv} source=${srcV}`, v, mv, fv, srcV, entries: z.entries.size };
}

const red = { j: 0, c: 0 };
(() => {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'w-vsix-rel-')), redSay = (id, caught, info) => { red.j++; if (caught) red.c++; else fails++; say(`  §VSIX_REL_RED id=${id} detected=${caught ? 'Y' : 'N'} ${info}`); };
  try {
    // V1
    const r = cp.spawnSync(process.execPath, [PACK, '--out', TMP], { encoding: 'utf8' }), line = (r.stdout.match(/^§CODEFACTS_PACK .*$/m) || [''])[0], file = (/ file=(\S+)/.exec(line) || [])[1];
    const v1 = claim('V1', r.status === 0 && !!file && fs.existsSync(file) && path.dirname(file) === TMP && /^code-facts-.+\.vsix$/.test(path.basename(file || '')), `exit=${r.status} ${line.slice(0, 200)}`);
    if (!v1) { inconclusive.push('V2-V4: nothing packed'); throw new Error('no pack'); }
    // V2 + V3
    const z0 = readZip(fs.readFileSync(file)), j = judge(file); let ut = 'NOT-ON-THIS-MACHINE';
    const u = cp.spawnSync('unzip', ['-t', file], { encoding: 'utf8' }); if (!u.error) ut = u.status === 0 && /No errors detected/.test(u.stdout) ? 'PASS' : 'FAIL(' + u.status + ')';
    claim('V2', z0.ok && z0.entries.has('extension/package.json') && z0.entries.has('extension/extension.js') && !/^FAIL/.test(ut), `entries=${z0.entries.size} own_reader=${z0.ok ? 'OK' : 'WRONG ' + z0.why} extension/package.json=${z0.entries.has('extension/package.json') ? 'Y' : 'N'} extension/extension.js=${z0.entries.has('extension/extension.js') ? 'Y' : 'N'} unzip_t=${ut}`);
    claim('V3', j.ok, `zip=${j.v} manifest=${j.mv} file=${j.fv} source_package_json=${j.srcV}${j.ok ? '' : ' ' + j.why}`);
    // V4: the workflow text, then --attach with a stub gh
    const rd = f => fs.readFileSync(path.join(ROOT, '.github', 'workflows', f), 'utf8'), ATT = 'node devtools/vscode/pack.js --attach "${{ steps.release.outputs.tag_name }}"', COND = '${{ steps.release.outputs.release_created }}';
    const wfJudge = (f, t) => {
      const act = t.indexOf('uses: googleapis/release-please-action@v4'), id = t.lastIndexOf('id: release', act + 200), att = t.indexOf(ATT), co = t.indexOf('ref: ${{ steps.release.outputs.tag_name }}');
      const stepAt = t.lastIndexOf('- name: Attach the Code Facts add-on', att), stepText = att >= 0 && stepAt >= 0 ? t.slice(stepAt, att) : '';
      return { f, ok: act >= 0 && id >= 0 && Math.abs(id - act) < 200 && att > act && co > act && co < att && stepText.includes('if: ' + COND), act, att };
    };
    const wf = ['release-please.yml', 'auto-publish-release.yml'].map(f => wfJudge(f, rd(f)));
    const bin = path.join(TMP, 'bin'), rec = path.join(TMP, 'gh_args.txt'); fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'gh'), '#!/bin/sh\nprintf "%s\\n" "$@" > "' + rec + '"\nexit ${GH_STUB_EXIT:-0}\n'); fs.chmodSync(path.join(bin, 'gh'), 0o755);
    const env = Object.assign({}, process.env, { PATH: bin + path.delimiter + process.env.PATH }), out2 = path.join(TMP, 'att');
    const at = cp.spawnSync(process.execPath, [PACK, '--out', out2, '--attach', 'v9.9.9-witness'], { encoding: 'utf8', env }), args = fs.existsSync(rec) ? fs.readFileSync(rec, 'utf8').trim().split('\n') : [];
    const packed = path.join(out2, path.basename(file)), attOk = at.status === 0 && /§CODEFACTS_PACK_ATTACH tag=v9\.9\.9-witness .*verdict=PASS/.test(at.stdout) && args.join(' ') === ['release', 'upload', 'v9.9.9-witness', packed, '--clobber'].join(' ') && judge(packed).ok;
    claim('V4', wf.every(x => x.ok) && attOk, wf.map(x => `${x.f}=${x.ok ? 'Y' : 'N'}`).join(' ') + ` attach_with_stub_gh: exit=${at.status} gh_args=${JSON.stringify(args.join(' ')).slice(0, 160)} uploads_the_packed_file=${attOk ? 'Y' : 'N'}`);
    // RED
    const P = require(PACK), pj = fs.readFileSync(SRC_PKG);
    const mk = (name, entries) => { const f = path.join(TMP, name); fs.writeFileSync(f, P.zip(entries)); return f; };
    const base = [{ name: 'extension.vsixmanifest', data: readZip(fs.readFileSync(file)).entries.get('extension.vsixmanifest') }, { name: '[Content_Types].xml', data: Buffer.from('<Types/>') }];
    redSay('R1', !judge(mk('code-facts-' + j.srcV + '.vsix', base)).ok, 'a pack with no extension/ folder is refused');
    const pj2 = JSON.parse(pj.toString('utf8')); pj2.version = '0.0.0-red';
    redSay('R2', !judge(mk('code-facts-' + j.srcV + '-r2.vsix', base.concat([{ name: 'extension/package.json', data: Buffer.from(JSON.stringify(pj2)) }, { name: 'extension/extension.js', data: Buffer.from('//') }]))).ok, 'a pack whose extension/package.json says 0.0.0-red is refused');
    const bad = Buffer.from(fs.readFileSync(file)), z = readZip(bad); const cdir = bad.readUInt32LE(bad.length - 22 + 16); bad.writeUInt32LE((bad.readUInt32LE(cdir + 16) ^ 1) >>> 0, cdir + 16); fs.writeFileSync(path.join(TMP, 'crc.vsix'), bad);
    redSay('R3', z.ok && !readZip(fs.readFileSync(path.join(TMP, 'crc.vsix'))).ok, 'a pack with the first entry\'s CRC-32 broken is refused by the reader');
    const at2 = cp.spawnSync(process.execPath, [PACK, '--out', out2, '--attach', 'v9.9.9-witness'], { encoding: 'utf8', env: Object.assign({}, env, { GH_STUB_EXIT: '1' }) });
    let oldWf = null; try { oldWf = cp.execFileSync('git', ['show', 'origin/main:.github/workflows/release-please.yml'], { cwd: ROOT, encoding: 'utf8' }); } catch (e) { oldWf = null; }
    if (oldWf != null && !oldWf.includes('--attach')) redSay('R5', !wfJudge('release-please.yml@origin/main', oldWf).ok, 'release-please.yml as it is on main before this step is judged N');
    redSay('R4', at2.status !== 0 && /§CODEFACTS_PACK_ATTACH .*verdict=FAIL/.test(at2.stdout), `an upload that fails: exit=${at2.status} ${(at2.stdout.match(/§CODEFACTS_PACK_ATTACH .*$/m) || ['(no line)'])[0].slice(0, 120)}`);
  } catch (e) { if (e.message !== 'no pack') { fails++; say('  §VSIX_REL_CRASH ' + String(e.stack || e).slice(0, 300)); } }
  finally { fs.rmSync(TMP, { recursive: true, force: true }); }

  // --release: a release cut after the step was added must carry the file
  let release = 'NOT-RUN';
  if (process.argv.includes('--release')) {
    const srcV = JSON.parse(fs.readFileSync(SRC_PKG, 'utf8')).version;
    let since = ''; try { since = cp.execFileSync('git', ['log', 'origin/main', '-S', '--attach "${{ steps.release.outputs.tag_name }}"', '--format=%cI', '--reverse', '--', '.github/workflows/release-please.yml'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)[0] || ''; } catch (e) { since = ''; }
    let rel = null; try { rel = JSON.parse(cp.execFileSync('gh', ['release', 'view', '--json', 'tagName,publishedAt,assets'], { cwd: ROOT, encoding: 'utf8' })); } catch (e) { inconclusive.push('gh release view failed'); }
    if (rel) {
      const after = since && rel.publishedAt > since, has = (rel.assets || []).some(a => a.name === 'code-facts-' + srcV + '.vsix');
      release = !since ? 'WAITING(the step is not on main yet)' : !after ? `WAITING(latest ${rel.tagName} published ${rel.publishedAt}, before the step ${since})` : has ? rel.tagName : 'MISSING(' + rel.tagName + ' has no code-facts-' + srcV + '.vsix)';
      if (/^MISSING/.test(release)) fails++;
    }
  }
  const verdict = fails ? 'FAIL' : inconclusive.length ? 'INCONCLUSIVE' : /^WAITING/.test(release) ? 'WAITING' : 'PASS';
  inconclusive.forEach(x => say('  §VSIX_REL_INCONCLUSIVE ' + x));
  const yn = k => (k in C ? (C[k] ? 'Y' : 'N') : '-');
  say(`§VSIX_REL_W packed=${yn('V1')} zip_ok=${yn('V2')} manifest_version=${C.V3 ? JSON.parse(fs.readFileSync(SRC_PKG, 'utf8')).version : yn('V3')} workflow_step=${yn('V4')} red=${red.c}/${red.j} release=${release} verdict=${verdict}`);
  process.exit(verdict === 'PASS' || verdict === 'WAITING' ? 0 : 1);
})();
