#!/usr/bin/env bash
# prompts/CI_DOCS_ONLY.md — changed paths on stdin, one per line; prints docs_only=true|false.
files=$(grep -v '^$' || true)
n=$(printf '%s' "$files" | grep -c '' || true)
r=false
if [ "$n" -gt 0 ] && [ "$n" -lt 300 ] && ! printf '%s\n' "$files" | grep -qvE '^(reports|prompts|docs)/|\.md$'; then r=true; fi
echo "§CI_SCOPE files=$n docs_only=$r" >&2
echo "docs_only=$r"
