# viewer/ : the BIM viewer

Open a building (IFC, Revit or a model database) in the browser and look, ask, check, plan and cost it.

**[Open it](https://red1oon.github.io/bim-ootb/viewer/viewer.html)** · [Viewer guide](https://red1oon.github.io/BIMCompiler/BIMUserGuide/) · [Back to the suite](../README.md)

Film: [ask the building](https://youtu.be/ijcETbx-8Sc) (1:35)

## Where to start reading

| Job | Files |
|:--|:--|
| Page and start-up | `viewer.html`, `main.js` |
| 3D scene and loading | `scene.js`, `streaming.js` |
| Importing a file | `import.js`, `import_worker.js`, `import_db_builder.js` |
| Find and Ask | `find_ask.js`, `find_ask_grammar.js`, `nlp.js` |
| Clash | `clash_narrow.js`, `clash_matrix.js`, `clash_report.js` |
| 4D schedule | `time_machine.js`, `schedule_gate.js`, `schedule_author.js` |
| 5D and 6D reports | `boq_charts.html`, `carbon_report.js`, `rates/` |
| Languages | `locales/` |

`modules.json` lists the modules, when each one loads and what it depends on.
Changing the model itself belongs in the [Modeller](../modeller/README.md).
