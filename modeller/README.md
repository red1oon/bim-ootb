# modeller/ : the DAGeVu modeller

Author and change a building in the browser. Each edit is a row in the operation log, and the geometry is rebuilt from that log, so edits can be replayed and undone.

**[Open it](https://red1oon.github.io/bim-ootb/modeller/modeller.html)** · [First steps](https://red1oon.github.io/BIMCompiler/ModellerFirstSteps/) · [Modeller guide](https://red1oon.github.io/BIMCompiler/ModellerGuide/) · [2D drawings guide](https://red1oon.github.io/BIMCompiler/DXF2BIMGuide/) · [Back to the suite](../README.md)

Films: [modelling in the browser](https://youtu.be/3ZQDB-TriD4) · [2D scans to 3D](https://youtu.be/rUUIiJK1zIk) · [2D plans from a model](https://youtu.be/j7pKWFsGDOQ)

First steps film: [open in the Modeller](https://youtu.be/dQnQ6wZISa0) (1:55)

## Where to start reading

| Job | Files |
|:--|:--|
| Page | `modeller.html` |
| Geometry kernel (operation to mesh) | `bonsai_kernel.js`, `bonsai_kernel_worker.js` |
| Operation log | `kernel_ops.js` |
| Filling a building with structure and services | `str_walker_outliner.js`, `disc_walker.js` |
| 2D drawings to 3D (DXF, PDF) | `dxf2bim/`, `pdf2dxf/` |
| Command-line and helper tools | `tools/` |

The `.db` files here are sample buildings.
