# ⚠ DO NOT REMOVE — §RVT-IMPORT-WELD: a model opened from a .rvt gets a lean mesh on OUR import side (weld + coplanar merge)
> Scope: the JS import only (`viewer/import_worker.js` + `viewer/rvt_mesh_lean.js`), ONLY for a model opened from a .rvt. No reader change, no Rust, no DB change.
> **Read the log after every run**: exit 0 is not evidence. Verdicts are PASS / FAIL / INCONCLUSIVE (nothing judged). Honour this block until the prompt is DONE.
> Witness: `node viewer/tests/witness_rvt_weld.mjs FILE.rvt [OUTDIR]` (W-RVT-WELD). Lane: `prompts/RVT_LANE.md` (ROUTE COMPARISON 2026-12-21, next step (c)); owner approved 2026-12-22.

## 1. Issue
A .rvt opened through the reader has the same shape as Revit's own IFC and a fatter mesh: 2.1x the triangles, 2.8x the vertices on 1,072 matched elements (RVT_LANE.md ROUTE COMPARISON);
every triangle owns its 3 vertices, and a flat panel arrives as 1,854 triangles where 52 say the same. Heap is about 0.17 GB per million vertices: this is memory.

## 2. Rule (lossless; no class, no building, no name in it)
1. **Scope gate, one flag, one place.** `rvt_open.js` already marks the converted file (`_fromRvt`). `import.js _parseOneIFC` turns that mark into `leanMesh: true` on the worker message.
   The worker loads `rvt_mesh_lean.js` only then. An .ifc never has the mark, so its import neither loads nor runs any of this.
2. **Kill switch:** `?rvtweld=0` or `localStorage rvt_weld_off=1` (the `rvt_off` style) gives today's path back.
3. **Coplanar merge**, inside one placed part of one element: neighbours across a shared edge (exact float32 positions, opposite direction, exactly one such neighbour) form one region while all
   their corners lie within TOL of the region's plane and face the same way. The plane is fitted to the region as it grows, starting at its largest triangle, and every corner is checked against the
   final plane. *(First draft kept the first triangle's own plane; W2_KNOWN failed on the Einhoven wall: 1 µm rounding tilts a small triangle too much to extrapolate across the wall, which is
   exactly the fine-grid panel this task is about.)* A triangle takes part only if it is flat shaded today (its three corner normals are its own face
   normal); a smooth-shaded triangle passes through untouched. Inside a region a vertex is removed and its star re-triangulated when
   (a) it is interior to the region, or (b) it is on the outline and lies within TOL of the straight line between its two outline neighbours p and q, and every face region that runs p-v-q or q-v-p
   can drop it in the same step. Those regions must pair up (as many one way as the other) so the seam stays closed; an unpaired one (an open sheet) may drop v only when nothing else is there.
   So (b) cannot open a crack, and an outline (holes included) keeps every corner.
   *(First draft asked for exactly two neighbours over ALL faces at v; the control W2_KNOWN failed on 1 of 152 shapes, a window whose pane and frame touch along lines of different lengths.)*
   A region left with no removable vertex has the minimum triangles for its outline: any triangulation of the same outline vertices has the same count.
4. **Weld:** the existing `viewer/vertex_weld.js` (`VertexWeld.weld`: exact float32 position, derived normals within cos 0.999999, a crease is never merged). No second weld is written.
5. **Unchanged on purpose:** the element centre (today's vertex average), the bounding box fields and `element_surfaces.tri_count` (the FILE's own count per part, which also picks the material
   name) are taken from today's mesh before the pass. Part order in the index buffer is kept.
6. **Element proof:** after the pass, area within 1e-6, box within TOL and no new open edge, else the element gets the weld alone (`weld_only=` in the log).
7. A step that cannot be proven (a star that is not one simple ring, an ear with no height, a diagonal that already exists) is not taken: the triangles stay as they are.

## 3. Tolerance
`TOL = sqrt(3) * (1e-6 + 2 * ulp32(extent))` metres; extent = the element's largest local coordinate, ulp32 = the float32 step at that size. About 2.6 µm for a 3 m element, 8 µm for a 27 m one.
Why: the reader writes coordinates with 6 decimals (a 1 µm step, so ±0.5 µm per axis, once for the point and once for the plane), then web-ifc and the import each hold them as float32.
Measured on the public sample, the offset of a neighbour's far corner from the plane, all edge pairs facing the same way: noise and real angles are separated by a wide gap (numbers in RESULT).
**Area guard:** dropping an outline point moves area by offset x length / 2; the running sum per element may not pass 2.5e-7 of its area. Beyond it the point stays.

## 4. Claims (each a `§W_RVT_WELD_*` line)
| claim | proves or disproves |
|---|---|
| W1 | the shape changed: per element, bbox min / max within TOL, area within 1e-6 relative, signed volume within TOL x area + 1e-6 relative and of the same sign where today's mesh is closed, still closed, two-way surface distance (the M1 metric, exact point-to-triangle, both ways) within TOL. RED: one triangle dropped and one mesh shifted 10 mm must fail |
| W2 | it does nothing: vertices and triangles must fall; equal = NO-OP = FAIL |
| W2_KNOWN | the merge does not reach the fewest triangles: every distinct shape of the file with each triangle cut into 16 must come back to today's count or fewer, same shape (a control made from the file's own shapes) |
| W3 | hard edges were softened: at sampled surface points the drawn normal equals today's. RED: a weld by position only must fail |
| W1 / W3 AS_TEST_SHAPES | the same pass on the public IFCs' real meshes (curved furniture included), called directly by the witness; an .ifc import never runs it |
| W4 | an .ifc is touched: the public IFCs through this tree and through `origin/main`: every hash, buffer and field byte-identical, and import.js posts no flag for them |
| W5 | the kill switch does not restore today's path: .rvt with the switch set = `origin/main`, byte-identical; the real import.js posts no flag |
| W6 | something besides the mesh changed: every non-geometry field equal on the .rvt |
| W7 | a merged real shape falls under the "12 triangles or fewer = box" test of `standin_box.js` and vanishes: the not-drawn set must be the same before and after |

Cost line, every .rvt import: `§RVT_WELD elements= touched= verts=a->b tris=a->b hashes=a->b secs= heap_mb=`.

## 5. Files
`viewer/rvt_mesh_lean.js` (new, pure, dual export), `viewer/import_worker.js` (one call), `viewer/import.js` (the flag), `viewer/modules.json` (declared lazy, not precached: like the rest of the .rvt route), `viewer/tests/witness_rvt_weld.mjs`.
`CACHE_VERSION` is derived from the files at deploy (`sw.src.js`, J6-L3): no hand bump. The Modeller's own extraction loop (`modeller/dxf2bim/ifc_extract_core.js`) is NOT wired: a separate step.

## 6. RESULT
**2026-12-22: built, NOT pushed. W2 FAILS on the named public sample.** Same shape, same hard edges, .ifc untouched, kill switch proven; but that file has nothing to merge.

| public file | elements | vertices | triangles | distinct shapes | pass, Node | verdict |
|---|---|---|---|---|---|---|
| `2024_Core_Interior.rvt` | 834 | 73,458 -> 43,482 (-40.8 %) | 24,860 -> 24,860 | 152 -> 152 | 0.13 s | **FAIL: W2** (14 of 15 pass) |
| `Revit_IFC5_Einhoven.rvt` | 27 | 3,180 -> 1,552 (-51.2 %) | 1,060 -> 1,028 | 4 -> 4 | 0.02 s | INCONCLUSIVE: W7 (no box-shaped element to judge; the other 14 pass) |

- **Why W2 fails:** a separate count (per plane, not the merge's own code) finds 0 removable points in today's mesh of that file: its bodies are already at their fewest triangles.
  With every triangle cut into 16 the merge comes back to today's count on 152 of 152 shapes (61,056 -> 3,816), same shape. So the merge works; this sample cannot show it. The 1,854-triangle panel was in a team file.
- **Tolerance, measured on both files:** same-facing neighbours are off the plane by at most 2.26e-6 m (rounding), and the smallest real step is 1.93e-3 m. TOL (2 to 8 µm) sits between.
- **Not proven:** the saving and the time on a large file. Heap was not measured (Node has no `performance.memory`). No public .rvt with curved shapes was at hand; curved meshes were judged on the public IFCs' furniture as test shapes.
- **Before a push:** W2 needs a public .rvt with a fine-grid flat mesh, or the owner's word on the claim; and `modules.json depsReview` must be re-read and signed by a person
  (W-MANIFEST-ROUNDTRIP fails until then: `import_worker.js` now also loads `rvt_mesh_lean.js` and `vertex_weld.js`). The other 23 local CI steps that ran passed.
