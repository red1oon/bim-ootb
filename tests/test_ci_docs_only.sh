#!/usr/bin/env bash
# Issue proved: a code change must never skip the browser tests (prompts/CI_DOCS_ONLY.md).
cd "$(dirname "$0")"; fail=0; n=0
t() { n=$((n+1)); got=$(printf "$2" | bash ci_docs_only.sh 2>/dev/null); [ "$got" = "docs_only=$1" ] || { echo "FAIL $3 got=$got"; fail=1; }; }
t true  'reports/a.html\nprompts/b.md\nREADME.md\n' docs
t false 'viewer/viewer.html\n' app-page
t false 'index.html\n' landing-page
t false 'reports/a.html\nviewer/main.js\n' mixed
t false 'viewer/old.js\nreports/old.js\n' rename-out-of-code
t false '' empty
t false "$(printf 'reports/%s.html\\n' $(seq 300))" truncated-list
[ $fail = 0 ] && echo "§CI_SCOPE_TEST cases=$n verdict=PASS" || { echo "§CI_SCOPE_TEST verdict=FAIL"; exit 1; }
