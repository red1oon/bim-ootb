# RvtDelta — apply a BIM OOTB change file inside the user's own Revit (§RVT-ROUNDTRIP-B)
* `RvtDelta.Core` — every decision (guards, frame fit, per-op id/category/location checks, result file). No Revit reference; builds on Linux.
* `RvtDelta.Revit` — the thin adapter (Revit PUBLIC API only): `RevitModel` (IModel), `Command` (File dialog -> Applier -> result file), `IfcGuid` (pure maths, checked on Linux), `RvtDelta.addin`.
* STATUS 2026-12-17: Core compiles; the adapter is WRITTEN BUT NOT YET COMPILED OR RUN (it needs RevitAPI.dll from a Revit install). Witness W-RVTDELTA-REVIT = first Windows session.
* Build on Windows: `dotnet build RvtDelta.Revit -p:RevitDir="C:\Program Files\Autodesk\Revit 2026"`; copy `RvtDelta.Revit.dll`, `RvtDelta.Core.dll`, `RvtDelta.addin` to `%APPDATA%\Autodesk\Revit\Addins\2026\`.
* Refuses cloud / workshared models. Never saves: the user saves. Applying the same file twice is refused (marker kept in the model).
