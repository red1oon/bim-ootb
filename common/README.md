# common/ : code the apps share

Not an app of its own. Code that more than one of [viewer](../viewer/README.md), [modeller](../modeller/README.md) and [erp](../erp/README.md) needs lives here, so there is one copy to fix.

[Back to the suite](../README.md)

| Job | Files |
|:--|:--|
| Saving and opening files | `file_store.js`, `dict_save.js`, `import_key.js` |
| Undo and history bar | `history_bar.js`, `history_tap.js`, `whole_history.js` |
| Rooms, storeys, grids, views | `room_graph.js`, `storey_raster.js`, `grid_axes.js`, `model_views.js` |
| Issue files (BCF) | `bcf_read.js`, `bcf_write.js` |
| Help and command line | `help/`, `door/` |
| Spoken and typed talk | `talk/` |
| Exchange between devices | `comm/` |
| Third-party libraries | `lib/` |

A change here can affect several apps, so check each app that loads the file.
