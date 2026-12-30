# bim-ootb: for AI-assisted sessions

People: start at `README.md`. This file is short on purpose; it points, it does not repeat.

## The JASAD rule (ONLY when changing app code: `viewer/`, `modeller/`, `erp/`, `common/`)
Before changing or adding app code, read **`devtools/code-facts/README.md`, section "The JASAD rule"**, and follow it.
Its first two lines, as commands:
```
node devtools/code-facts/code-facts.js context <file>     # look before you change
node devtools/code-facts/code-facts.js check --ci         # check before you push
```
Not for docs, films, prompts or data-only changes.
