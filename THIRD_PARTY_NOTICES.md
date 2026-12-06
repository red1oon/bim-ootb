# Third-party notices

This project's own code is MIT (see [LICENSE](LICENSE)); the GPL-2.0 exception for parts of `erp/` is described in the
[README](README.md#license). The components below are **not** this project's work and keep their own licences. Full licence
texts are in [LICENSES/](LICENSES/). Licences are taken from the upstream packages; the bundled copies are unmodified.

## Libraries and WebAssembly modules
| Component | Where | Licence | Source |
|---|---|---|---|
| web-ifc 0.0.77 (+ `web-ifc.wasm`) | `common/lib/`, `modeller/lib/`, `viewer/lib/` | MPL-2.0 ([text](LICENSES/MPL-2.0.txt)) | https://github.com/ThatOpen/engine_web-ifc |
| occt-wasm (OpenCascade compiled to WebAssembly) | `modeller/lib/kernel/` | `occt-wasm.wasm`: LGPL-2.1-only, from Open CASCADE Technology ([text](LICENSES/LGPL-2.1.txt)); JS bindings: MIT OR Apache-2.0 | https://github.com/andymai/occt-wasm · https://github.com/Open-Cascade-SAS/OCCT |
| planegcs (FreeCAD's sketch constraint solver, + `planegcs.wasm`) | `common/lib/planegcs/`, `modeller/lib/planegcs/`, `viewer/lib/planegcs/` | LGPL-2.0-or-later ([text](LICENSES/LGPL-2.0.txt)) | https://github.com/Salusoft89/planegcs |
| sql.js (+ `sql-wasm*.wasm`; SQLite itself is public domain) | `common/lib/`, `erp/sqljs/`, `erp/lib/`, `modeller/lib/`, `viewer/lib/` | MIT | https://github.com/sql-js/sql.js |
| sql.js-httpvfs build (`httpvfs-sql-wasm.wasm`) | `viewer/lib/` | Apache-2.0 ([text](LICENSES/Apache-2.0.txt)) | https://github.com/phiresky/sql.js-httpvfs |
| three.js | `modeller/lib/`, `sandbox/` and others | MIT (licence header in each file) | https://github.com/mrdoob/three.js |
| three-mesh-bvh | `common/lib/` | MIT (`common/lib/three-mesh-bvh.LICENSE`) | https://github.com/gkjohnson/three-mesh-bvh |
| pdf.js | `modeller/lib/pdfjs/` | Apache-2.0 (`modeller/lib/pdfjs/LICENSE`) | https://github.com/mozilla/pdf.js |
| pdf-lib | `pdf/lib/pdf-lib/` | MIT (`LICENSE.md` there) | https://github.com/Hopding/pdf-lib |
| jsQR | `pdf/lib/jsqr/` | Apache-2.0 (`LICENSE` there) | https://github.com/cozmo/jsQR |
| PDFKit | `common/pdfwriter/` | MIT (`pdfkit.LICENSE`) | https://github.com/foliojs/pdfkit |
| ag-psd, qrcode-generator | `oplogpic/` | MIT (licence files and `NOTICE.txt` there) | see `oplogpic/NOTICE.txt` |

Other bundled scripts keep the licence stated in their file headers.
LGPL components are shipped as separate, replaceable files (`.js` + `.wasm`) loaded at run time; you may swap in your own build.

## Fonts
| Font | Where | Licence |
|---|---|---|
| Liberation Sans (Regular, Bold) | `common/pdfwriter/fonts/` | SIL Open Font License 1.1 ([text](LICENSES/OFL-1.1.txt)) |
| Noto Sans Lao, Noto Sans Thai (Regular, Bold) | `common/pdfwriter/fonts/` | SIL Open Font License 1.1 ([text](LICENSES/OFL-1.1.txt)) |

## Textures and cut-outs
| Content | Where | Licence |
|---|---|---|
| Ground and material textures (Poly Haven, ambientCG) | `viewer/textures/ground/`, `viewer/textures/materials/` | CC0 1.0 (see `NOTICE.txt` there) |
| Human-figure cut-outs (Skalgubbar) | `viewer/textures/staffage/people/` | the creator's own terms, **not** CC0 or MIT (see `NOTICE.txt` there) |
| Tree cut-outs (freecutout.com) | `viewer/textures/staffage/trees/` | freecutout.com terms, **not** CC0 or MIT (see `NOTICE.txt` there) |

## Sample models and reference documents
Sample buildings and product objects (e.g. `IFC/`, `IFC/LOD/`, `test/*.obj`, `tests/fixtures/*.ifc` and the databases extracted
from them) and reference documents under `logs/` are third-party material used for testing and are **not** covered by this
project's MIT licence. Their copyright stays with their authors.

`samples/german_house_scan/` holds sheets extracted by this project's reader from a private house plan used as a test bed with
the owner's permission; they contain geometry and drawing marks only (see its README).
