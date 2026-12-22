// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com> · SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — §GPU-PATCH sandbox (spec: prompts/RVT_LANE.md "§GPU-PATCH — SPEC"). Nothing in the product loads this file.
// Issue it proves or disproves: "a big curved face can be kept as the grid of bicubic patches the .rvt holds and drawn as ONE small
// flat grid repeated once per patch, bent into shape in the vertex shader: megabytes where triangles cost hundreds, detail = one number".
// Claims G0-G5 print as §GPU_PATCH_* lines. Read the log after every run; an exit code is not evidence. No screenshot is taken:
// the card's own numbers are read back (transform feedback) and compared.
// The patch formula is the reader's (rvt-rs src/research/native_parametric_surface.rs hermite_basis / hermite_cell_patch), copied.
// usage: node viewer/tests/sandbox_rvt_gpu_patch.mjs            (public control only: a synthetic quarter cylinder)
//        RVT_PATCH_DUMP_DIR=<dir of face_*.json from the debug reader> RVT_PASS3_LOG=<that run's arc.log> node …   (private: counts only print)
//        GPU_PATCH_NO_PAGE=1 skips the headless page (G1 then reads INCONCLUSIVE).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const FT = 304.8;                                   // millimetres per foot: the reader works in feet
const out = [];
const log = (s) => { console.log(s); out.push(s); };

// ---- the reader's formula ------------------------------------------------------------------------------------------------------
function basis(end, x) {                             // [value, d/dx, tangent weight, its d/dx]; only 0 and 2 are used for the point
  return end === 0 ? [2 * x * x * x - 3 * x * x + 1, 0, x * x * x - 2 * x * x + x, 0]
                   : [-2 * x * x * x + 3 * x * x, 0, x * x * x - x * x, 0];
}
function cellPoint(F, i, j, t, s, scaleTangents = true) {
  const nu = F.u.length, du = F.u[i + 1] - F.u[i], dv = F.v[j + 1] - F.v[j], p = [0, 0, 0];
  const su = scaleTangents ? du : 1, sv = scaleTangents ? dv : 1;
  for (let a = 0; a < 2; a++) {
    const ta = basis(a, t);
    for (let b = 0; b < 2; b++) {
      const sb = basis(b, s), o = ((j + b) * nu + i + a) * 12, n = F.nodes;
      for (let k = 0; k < 3; k++) {
        p[k] += n[o + k] * ta[0] * sb[0] + n[o + 3 + k] * su * ta[2] * sb[0] + n[o + 6 + k] * sv * ta[0] * sb[2] + n[o + 9 + k] * su * sv * ta[2] * sb[2];
      }
    }
  }
  return p;
}
function cellOf(k, x) { let i = 0; while (i < k.length - 2 && k[i + 1] <= x) i++; return i; }
function surfacePoint(F, u, v, scaleTangents = true) {
  const i = cellOf(F.u, u), j = cellOf(F.v, v);
  return cellPoint(F, i, j, (u - F.u[i]) / (F.u[i + 1] - F.u[i]), (v - F.v[j]) / (F.v[j + 1] - F.v[j]), scaleTangents);
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ---- G4: which patches are whole inside the outline ------------------------------------------------------------------------------
function classify(F) {
  const E = [];
  for (const r of F.loops) for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; if (a[0] !== b[0] || a[1] !== b[1]) E.push([a, b]); }
  const inside = (p) => { let c = false; for (const [a, b] of E) if ((a[1] > p[1]) !== (b[1] > p[1]) && a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]) > p[0]) c = !c; return c; };
  // a segment against the OPEN inside of a box (an outline lying on a patch border does not cut the patch): Liang-Barsky
  const cuts = (a, b, x0, x1, y0, y1) => {
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
      if (p === 0) { if (q <= 0) return false; } else { const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    }
    return t1 - t0 > 1e-12;
  };
  const whole = []; let cut = 0, outside = 0;
  const nu = F.u.length - 1, nv = F.v.length - 1;
  // outline edges bucketed by the v rows they span, so each patch tests few of them
  const rows = Array.from({ length: nv }, () => []);
  for (const e of E) { const lo = Math.min(e[0][1], e[1][1]), hi = Math.max(e[0][1], e[1][1]); for (let j = 0; j < nv; j++) if (hi >= F.v[j] && lo <= F.v[j + 1]) rows[j].push(e); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const eu = 1e-7 * (F.u[i + 1] - F.u[i]), ev = 1e-7 * (F.v[j + 1] - F.v[j]);
    const x0 = F.u[i] + eu, x1 = F.u[i + 1] - eu, y0 = F.v[j] + ev, y1 = F.v[j + 1] - ev;
    if (rows[j].some(([a, b]) => cuts(a, b, x0, x1, y0, y1))) cut++;
    else if (inside([(x0 + x1) / 2, (y0 + y1) / 2])) whole.push([i, j]);
    else outside++;
  }
  return { whole, cut, outside };
}

// ---- G2: the resolution ladder -------------------------------------------------------------------------------------------------
function ladderError(F, cells, N, maxCells) {
  const step = Math.max(1, Math.floor(cells.length / maxCells)), errs = [];
  for (let c = 0; c < cells.length; c += step) {
    const [i, j] = cells[c];
    const P = (t, s) => cellPoint(F, i, j, t, s);
    const G = []; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) G.push(P(x / N, y / N));
    const at = (x, y) => G[y * (N + 1) + x];
    let worst = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      for (const tri of [[[x, y], [x + 1, y], [x + 1, y + 1]], [[x, y], [x + 1, y + 1], [x, y + 1]]]) {
        const q = tri.map(([a, b]) => at(a, b));
        const probes = [[0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]];
        for (const w of probes) {
          const t = (w[0] * tri[0][0] + w[1] * tri[1][0] + w[2] * tri[2][0]) / N, s = (w[0] * tri[0][1] + w[1] * tri[1][1] + w[2] * tri[2][1]) / N;
          const flat = [0, 1, 2].map(k => w[0] * q[0][k] + w[1] * q[1][k] + w[2] * q[2][k]);
          worst = Math.max(worst, dist(P(t, s), flat));
        }
      }
    }
    errs.push(worst);
  }
  errs.sort((a, b) => a - b);
  return { worst: errs[errs.length - 1] ?? 0, p99: errs[Math.floor(0.99 * (errs.length - 1))] ?? 0, judged: errs.length };
}

// ---- G1: the same formula on the graphics card, read back ------------------------------------------------------------------------
const PAGE = `
<canvas id=c width=4 height=4></canvas><script>
window.run = (nodesB64, cells, nu, N) => {
  const bin = atob(nodesB64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const nodes = new Float32Array(buf.buffer);                           // 12 floats per node, relative to the face's first point
  const gl = document.getElementById('c').getContext('webgl2'); if (!gl) return { error: 'no webgl2' };
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const VS = \`#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  uniform sampler2D uNodes; uniform int uW; uniform int uNU; uniform float uN;
  in float aIdx; in vec4 aCell; out vec3 vPos;
  vec3 nd(int node, int k) { int idx = node * 4 + k; return texelFetch(uNodes, ivec2(idx % uW, idx / uW), 0).xyz; }
  void basis(int end, float x, out float b0, out float b2) {
    if (end == 0) { b0 = 2.*x*x*x - 3.*x*x + 1.; b2 = x*x*x - 2.*x*x + x; } else { b0 = -2.*x*x*x + 3.*x*x; b2 = x*x*x - x*x; } }
  void main() {
    int n1 = int(uN) + 1, id = int(aIdx); float t = float(id % n1) / uN, s = float(id / n1) / uN;
    int i = int(aCell.x), j = int(aCell.y); float du = aCell.z, dv = aCell.w; vec3 p = vec3(0.);
    for (int a = 0; a < 2; a++) { float ta0, ta2; basis(a, t, ta0, ta2);
      for (int b = 0; b < 2; b++) { float sb0, sb2; basis(b, s, sb0, sb2); int node = (j + b) * uNU + i + a;
        p += nd(node, 0) * ta0 * sb0 + nd(node, 1) * du * ta2 * sb0 + nd(node, 2) * dv * ta0 * sb2 + nd(node, 3) * du * dv * ta2 * sb2; } }
    vPos = p; gl_Position = vec4(0., 0., 0., 1.); gl_PointSize = 1.; }\`;
  const FS = '#version 300 es\\nprecision mediump float; out vec4 o; void main() { o = vec4(1.); }';
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.transformFeedbackVaryings(pr, ['vPos'], gl.SEPARATE_ATTRIBS); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return { error: gl.getProgramInfoLog(pr) };
  gl.useProgram(pr);
  const W = 2048, texels = nodes.length / 3, H = Math.ceil(texels / W), tex = new Float32Array(W * H * 4);
  for (let i = 0; i < texels; i++) { tex[i * 4] = nodes[i * 3]; tex[i * 4 + 1] = nodes[i * 3 + 1]; tex[i * 4 + 2] = nodes[i * 3 + 2]; }
  const T = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.uniform1i(gl.getUniformLocation(pr, 'uNodes'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'uW'), W);
  gl.uniform1i(gl.getUniformLocation(pr, 'uNU'), nu); gl.uniform1f(gl.getUniformLocation(pr, 'uN'), N);
  const per = (N + 1) * (N + 1), idx = new Float32Array(per); for (let i = 0; i < per; i++) idx[i] = i;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b0 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b0); gl.bufferData(gl.ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const l0 = gl.getAttribLocation(pr, 'aIdx'); gl.enableVertexAttribArray(l0); gl.vertexAttribPointer(l0, 1, gl.FLOAT, false, 0, 0);
  const inst = new Float32Array(cells), b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
  const l1 = gl.getAttribLocation(pr, 'aCell'); gl.enableVertexAttribArray(l1); gl.vertexAttribPointer(l1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(l1, 1);
  const n = cells.length / 4, tfb = gl.createBuffer(); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, tfb);
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, n * per * 12, gl.STATIC_READ);
  const tf = gl.createTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, tfb);
  gl.enable(gl.RASTERIZER_DISCARD); const t0 = performance.now();
  gl.beginTransformFeedback(gl.POINTS); gl.drawArraysInstanced(gl.POINTS, 0, per, n); gl.endTransformFeedback(); gl.finish();
  const ms = performance.now() - t0; gl.disable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  const got = new Float32Array(n * per * 3); gl.bindBuffer(gl.ARRAY_BUFFER, tfb); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, got);
  const err = gl.getError();
  return { renderer, glError: err, drawCalls: 1, instances: n, pointsPerInstance: per, ms, textureBytes: tex.byteLength, instanceBytes: inst.byteLength, gridBytes: idx.byteLength,
           got: Array.from(got) };
};
</script>`;

async function gpuLeg(F, cells, N) {
  if (process.env.GPU_PATCH_NO_PAGE) return { skipped: 'GPU_PATCH_NO_PAGE set' };
  const pw = process.env.PLAYWRIGHT_DIR || path.join(process.env.HOME, 'bim-ootb', 'tests', 'node_modules', 'playwright');
  let chromium;
  try { chromium = createRequire(import.meta.url)(pw).chromium; } catch (e) { return { skipped: 'playwright not found at ' + pw }; }
  const origin = F.nodes.slice(0, 3), rel = new Float32Array(F.nodes.length);
  for (let i = 0; i < F.nodes.length; i += 12) { for (let k = 0; k < 3; k++) rel[i + k] = F.nodes[i + k] - origin[k]; for (let k = 3; k < 12; k++) rel[i + k] = F.nodes[i + k]; }
  const inst = []; for (const [i, j] of cells) inst.push(i, j, F.u[i + 1] - F.u[i], F.v[j + 1] - F.v[j]);
  // software rendering only: the owner's graphics card is left alone
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage(); await page.setContent(PAGE);
    const r = await page.evaluate(([b64, c, nu, n]) => window.run(b64, c, nu, n), [Buffer.from(rel.buffer).toString('base64'), inst, F.u.length, N]);
    if (r.error) return { skipped: 'page: ' + r.error };
    let worst = 0, k = 0;
    for (const [i, j] of cells) for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
      const p = cellPoint(F, i, j, x / N, y / N), g = [r.got[k] + origin[0], r.got[k + 1] + origin[1], r.got[k + 2] + origin[2]]; k += 3;
      worst = Math.max(worst, dist(p, g));
    }
    delete r.got; return { ...r, worstFt: worst, points: k / 3 };
  } finally { await browser.close(); }
}

// ---- the faces ---------------------------------------------------------------------------------------------------------------
function syntheticCylinder() {                        // G5: a quarter cylinder, radius 1 m, 2 m long, 4 x 2 patches; in feet as the reader's data
  const R = 1000 / FT, L = 2000 / FT, u = [0, 1, 2, 3, 4].map(k => k * Math.PI / 8), v = [0, L / 2, L], nodes = [];
  for (const vv of v) for (const uu of u) nodes.push(R * Math.cos(uu), R * Math.sin(uu), vv, -R * Math.sin(uu), R * Math.cos(uu), 0, 0, 0, 1, 0, 0, 0);
  const a = 0.1, b = Math.PI / 2 - 0.1;                // the outline cuts the first and last column of patches
  return { name: 'synthetic quarter cylinder', u, v, nodes, loops: [[[a, 0], [b, 0], [b, L], [a, L]]], samples: [], R, diag_ft: 0, trim_points: 4 };
}
function readDumps(dir) {
  return fs.readdirSync(dir).filter(f => /^face_\d+\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
}

const verdicts = {};
// G5 + the public half of G0 / G1
{
  const F = syntheticCylinder(), cl = classify(F);
  let worst = 0;                                       // the patches against the true cylinder; a cubic fit with exact end tangents is off by about R * step^4 / 384
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let t = 0; t <= 1; t += 0.05) { const p = cellPoint(F, i, j, t, 0.37); worst = Math.max(worst, Math.abs(Math.hypot(p[0], p[1]) - F.R)); }
  const predicted = F.R * Math.pow(Math.PI / 8, 4) / 384;
  let red = 0; for (let t = 0; t <= 1; t += 0.05) { const p = cellPoint(F, 1, 0, t, 0.37, false); red = Math.max(red, Math.abs(Math.hypot(p[0], p[1]) - F.R)); }
  const g = await gpuLeg(F, cl.whole, 8);
  const okFit = worst * FT < 0.1 && worst > 0.5 * predicted && worst < 2 * predicted, okRed = red * FT > 1;
  const okGpu = g.skipped ? null : g.worstFt * FT < 0.05 && g.glError === 0;
  verdicts.G5 = okFit && okRed && okGpu !== false ? (okGpu === null ? 'INCONCLUSIVE' : 'PASS') : 'FAIL';
  log(`§GPU_PATCH_G5 public control: patches whole=${cl.whole.length} cut=${cl.cut} outside=${cl.outside} (expected 4 / 4 / 0); patches off the true cylinder ${(worst * FT).toFixed(4)} mm ` +
      `(a cubic fit predicts ${(predicted * FT).toFixed(4)}); red control (tangents left unscaled) ${(red * FT).toFixed(1)} mm ${okRed ? 'FAILS as it must' : 'DID NOT FAIL'}; ` +
      (g.skipped ? `card: not run (${g.skipped})` : `card vs JS ${(g.worstFt * FT).toFixed(5)} mm over ${g.points} points, renderer="${g.renderer}", gl_error=${g.glError}`) + ` verdict=${verdicts.G5}`);
}

const dir = process.env.RVT_PATCH_DUMP_DIR;
if (!dir || !fs.existsSync(dir)) {
  log('§GPU_PATCH_G0 no face dump given (RVT_PATCH_DUMP_DIR): the file half is INCONCLUSIVE');
  log(`§GPU_PATCH verdict=${verdicts.G5 === 'PASS' ? 'INCONCLUSIVE (public control PASS, no real face read)' : verdicts.G5}`);
} else {
  const faces = readDumps(dir), minDiag = Number(process.env.GPU_PATCH_MIN_DIAG_M || 10) * 1000 / FT;
  // G0 on every dumped face
  let worst0 = 0, n0 = 0, red0 = 0;
  for (const F of faces) for (const sm of F.samples) { worst0 = Math.max(worst0, dist(surfacePoint(F, sm[0], sm[1]), sm.slice(2))); red0 = Math.max(red0, dist(surfacePoint(F, sm[0], sm[1], false), sm.slice(2))); n0++; }
  verdicts.G0 = n0 === 0 ? 'INCONCLUSIVE' : worst0 * FT < 0.001 && red0 * FT > 1 ? 'PASS' : 'FAIL';
  log(`§GPU_PATCH_G0 faces=${faces.length} reader_points_compared=${n0} max_difference_mm=${(worst0 * FT).toExponential(2)} red_control_mm=${(red0 * FT).toFixed(1)} verdict=${verdicts.G0}`);
  const big = faces.filter(F => F.diag_ft >= minDiag);
  // G4
  let whole = 0, cut = 0, outside = 0, nodeCount = 0; const cls = new Map();
  for (const F of big) { const c = classify(F); cls.set(F, c); whole += c.whole.length; cut += c.cut; outside += c.outside; nodeCount += F.nodes.length / 12; }
  const cellsAll = whole + cut + outside;
  log(`§GPU_PATCH_G4 big faces (diagonal >= ${(minDiag * FT / 1000).toFixed(0)} m)=${big.length} patches=${cellsAll} whole_inside=${whole} (${(100 * whole / Math.max(1, cellsAll)).toFixed(1)} %) cut_by_the_outline=${cut} (${(100 * cut / Math.max(1, cellsAll)).toFixed(1)} %) outside=${outside}`);
  // G2
  for (const N of [1, 2, 4, 8, 16]) {
    let w = 0, p = 0, judged = 0;
    for (const F of big) { const r = ladderError(F, cls.get(F).whole, N, N >= 8 ? 60 : 200); w = Math.max(w, r.worst); p = Math.max(p, r.p99); judged += r.judged; }
    log(`§GPU_PATCH_G2 steps_per_patch_side=${N} triangles_drawn=${2 * N * N * whole} worst_off_surface_mm=${(w * FT).toFixed(2)} p99_of_patches_mm=${(p * FT).toFixed(2)} patches_judged=${judged}`);
  }
  // G3
  const patchBytes = nodeCount * 12 * 4 + whole * 16, grid16 = 17 * 17 * 4;
  let triBytes = null, tris = 0, verts = 0, matched = 0;
  if (process.env.RVT_PASS3_LOG && fs.existsSync(process.env.RVT_PASS3_LOG)) {
    const rows = fs.readFileSync(process.env.RVT_PASS3_LOG, 'utf8').split('\n').filter(l => l.startsWith('§HERMITE_CDT3 ')).map(l => Object.fromEntries([...l.matchAll(/(\w+)=(\S+)/g)].map(m => [m[1], m[2]])));
    for (const F of big) { const key = (F.diag_ft * 0.3048).toFixed(3); const r = rows.find(r => r.diag_m === key && Number(r.trim_points) === F.trim_points);
      if (r) { matched++; tris += Number(r.triangles); verts += Number(r.inserted) + Number(r.trim_points); } }
    triBytes = verts * 24 + tris * 12;
  }
  log(`§GPU_PATCH_G3 patch_data_bytes=${patchBytes} (+ one grid ${grid16} bytes) nodes=${nodeCount}` + (triBytes === null ? ' triangle version: no log given' :
      ` | triangle version of the same faces (matched ${matched} of ${big.length}): triangles=${tris} shared_points=${verts} bytes=${triBytes} | ratio=${(triBytes / Math.max(1, patchBytes)).toFixed(0)} to 1`));
  // G1 on the face with the most whole patches
  const F1 = big.slice().sort((a, b) => cls.get(b).whole.length - cls.get(a).whole.length)[0];
  if (!F1) { verdicts.G1 = 'INCONCLUSIVE'; log('§GPU_PATCH_G1 no big face: INCONCLUSIVE'); }
  else {
    const g = await gpuLeg(F1, cls.get(F1).whole, 8);
    verdicts.G1 = g.skipped ? 'INCONCLUSIVE' : g.worstFt * FT < 0.05 && g.glError === 0 ? 'PASS' : 'FAIL';
    log('§GPU_PATCH_G1 one face: ' + (g.skipped ? `not run (${g.skipped})` :
      `whole_patches=${g.instances} draw_calls=${g.drawCalls} points_read_back=${g.points} card_vs_JS_max_mm=${(g.worstFt * FT).toFixed(5)} gl_error=${g.glError} renderer="${g.renderer}" ` +
      `bytes_on_card=${g.textureBytes + g.instanceBytes + g.gridBytes} (software rendering: its ${g.ms.toFixed(0)} ms says nothing about a real card)`) + ` verdict=${verdicts.G1}`);
  }
  const all = [verdicts.G0, verdicts.G1, verdicts.G5];
  log(`§GPU_PATCH verdict=${all.includes('FAIL') ? 'FAIL' : all.includes('INCONCLUSIVE') ? 'INCONCLUSIVE' : 'PASS'} (G0=${verdicts.G0} G1=${verdicts.G1} G5=${verdicts.G5}; G2-G4 are measurements)`);
}
if (process.env.GPU_PATCH_LOG) fs.writeFileSync(process.env.GPU_PATCH_LOG, out.join('\n') + '\n');
