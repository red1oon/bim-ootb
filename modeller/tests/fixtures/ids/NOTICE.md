# Third-party IDS test files (unmodified)

`IDS_wooden-windows.ids` and `IDS_wooden-windows_IFC.ifc` are copied byte for byte from the buildingSMART **IDS** repository, commit
`870f9c4e6e8f414e737b4d84ca1aa9b46fc6c8f3`:

- `Documentation/Examples/IDS_wooden-windows.ids` (sha256 `8a0485bfb2cdf504b9bac88345e6ce2f5c55e10334fdd98af236038a5bb99bb0`)
- `Documentation/Examples/IDS_wooden-windows_IFC.ifc` (sha256 `69101225aca1a00b0a0a0e14fcdcbf0cbeefc342565167129fda164959d8d14e`)

https://github.com/buildingSMART/IDS

(c) buildingSMART International Ltd. Licensed under the Creative Commons Attribution-NoDerivatives 4.0 International License
(CC BY-ND 4.0), https://creativecommons.org/licenses/by-nd/4.0/ (the repository's `LICENSE`). They are shared here unchanged, as that licence
allows; this repository's MIT licence does not apply to them. They are read only by `modeller/tests/witness_ids_app.js` (W-IDS-APP), which
refuses them (INCONCLUSIVE) if their sha256 differs from the values above. A control that needs a changed copy makes it in a temporary
folder and never writes it here.
