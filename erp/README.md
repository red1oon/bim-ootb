# erp/ : Kernel-ERP

An ERP that runs in the browser. Windows are drawn from the iDempiere Application Dictionary held in SQLite, and every change is recorded in a signed operation log.

**[Open it](https://red1oon.github.io/bim-ootb/erp/erp.html)** · [ERP guide](https://red1oon.github.io/BIMCompiler/ERPUserGuide/) · [Till guide](https://red1oon.github.io/BIMCompiler/TillUserGuide/) · [Back to the suite](../README.md)

[Film: a purchase, legacy iDempiere beside our twin (6 min)](https://youtu.be/A3RM2Uk0QMU)

Films: [a new company](https://youtu.be/k_zsoNGxqnw) · [till and kitchen](https://youtu.be/JjRiZ4BBcCM)

| Page | What it is |
|:--|:--|
| [`erp.html`](https://red1oon.github.io/bim-ootb/erp/erp.html) | The Application Dictionary app |
| [`idempiere.html`](https://red1oon.github.io/bim-ootb/erp/idempiere.html) | iDempiere-style client |
| [`till.html`](https://red1oon.github.io/bim-ootb/erp/till.html), `kitchen.html`, `branch_admin.html` | Shop till, kitchen screen, branch admin |
| [`glassbowl.html`](https://red1oon.github.io/bim-ootb/erp/glassbowl.html) | The engine drawn from its own data |

## Where to start reading

| Job | Files |
|:--|:--|
| Operation log kernel | `erp_kernel.js`, `kernel_ops.js`, `erp_signer.js` |
| Windows, rules, processes | `ad_ui.js`, `rule_fold.js`, `ad_process.js` |
| New company setup | `genesis.js` |
| Extensions | [`plugins/`](plugins/README.md) |
| Bringing data in | `migrate/`, [`odoo_agent/`](odoo_agent/README.md) |

Background: [ERP.md](ERP.md) · [OpLogERP.md](OpLogERP.md).

**Licence:** files marked `SPDX-License-Identifier: GPL-2.0-only`, and the iDempiere-derived data, are GPL-2.0. See [the main README](../README.md#license).
