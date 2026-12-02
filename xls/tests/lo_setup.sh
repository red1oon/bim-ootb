#!/bin/sh
# ⚠ DO NOT REMOVE - lo_setup.sh: LibreOffice CALC as an INDEPENDENT ORACLE for the /xls witnesses, on a machine that has LibreOffice but not its Calc package, WITHOUT root and
#   WITHOUT touching the installed copy (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6). READ THE OUTPUT: the last line names the wrapper; a failed step says which.
# What it does (Debian / Ubuntu): (1) if a Calc is already there (soffice converts a probe .csv to .csv-from-xlsx) it only writes the wrapper; else (2) copies the installed LibreOffice into <dir>/lo,
#   (3) `apt-get download`s every package `apt-get install --dry-run libreoffice-calc` would add (nothing is installed), unpacks them with `dpkg -x` and overlays Calc's libraries onto the copy,
#   (4) writes <dir>/run.sh: `run.sh <outdir> <file...>` converts each file's FIRST sheet to csv with a private HOME and UserInstallation, so nothing of the user's profile is read or written.
# The witnesses call this by themselves when XLP_LO_RUN is unset; they print INCONCLUSIVE (never PASS) when it cannot produce a working Calc.
# Use: sh xls/tests/lo_setup.sh [dir]   (default $XLP_LO_DIR or /tmp/xlp_lo). Prints the wrapper path on the last line. Nothing is committed; <dir> may be deleted at will.
set -e
OV=${1:-${XLP_LO_DIR:-/tmp/xlp_lo}}
mkdir -p "$OV"
if [ -x "$OV/run.sh" ] && [ -f "$OV/ok" ]; then echo "$OV/run.sh"; exit 0; fi
# is Calc already installed? (the probe: soffice with no private overlay loads an .xlsx made right here)
PROBE=$(mktemp -d)
python3 - "$PROBE/p.xlsx" <<'PY' 2>/dev/null || true
import sys, zipfile
z = zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED)
z.writestr('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
z.writestr('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
z.writestr('xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>')
z.writestr('xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')
z.writestr('xl/worksheets/sheet1.xml', '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1"><v>41</v></c><c r="B1"><f>A1+1</f></c></row></sheetData></worksheet>')
z.close()
PY
mkwrap() {   # $1 = soffice path, $2 = extra LD_LIBRARY_PATH, $3 = extra args
  cat > "$OV/run.sh" <<EOF
#!/bin/sh
# run.sh <outdir> <file...>: csv of the first sheet of each file (private HOME + UserInstallation; the user's LibreOffice profile is never touched). env XLP_LO_FILTER overrides the filter, e.g. 'csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,false,false,false,false,-1' = every sheet, raw values
OUT=\$1; shift
H=\$(mktemp -d)
export HOME=\$H
[ -n "$2" ] && export LD_LIBRARY_PATH="$2:\$LD_LIBRARY_PATH"
for f in "\$@"; do
  "$1" -env:UserInstallation=file://\$H/prof $3 --headless --convert-to "\${XLP_LO_FILTER:-csv}" --outdir "\$OUT" "\$f" >/dev/null 2>&1
done
rm -rf "\$H"
EOF
  chmod +x "$OV/run.sh"
}
works() { H=$(mktemp -d); rm -f "$PROBE/p.csv"; HOME=$H LD_LIBRARY_PATH="$2:$LD_LIBRARY_PATH" "$1" -env:UserInstallation=file://$H/prof $3 --headless --convert-to csv --outdir "$PROBE" "$PROBE/p.xlsx" >/dev/null 2>&1 || true; rm -rf "$H"; [ -f "$PROBE/p.csv" ] && grep -q '^41,42' "$PROBE/p.csv"; }
if [ -f "$PROBE/p.xlsx" ] && works soffice "" ""; then mkwrap soffice "" ""; touch "$OV/ok"; echo "xls lo_setup: Calc already installed" >&2; echo "$OV/run.sh"; exit 0; fi
echo "xls lo_setup: no Calc on this machine; building a private overlay in $OV (apt-get download + dpkg -x, nothing installed)" >&2
command -v apt-get >/dev/null && command -v dpkg-deb >/dev/null || { echo "xls lo_setup: FAILED apt-get/dpkg-deb not available (Debian/Ubuntu only)" >&2; exit 3; }
rm -rf "$OV/lo" "$OV/root" "$OV/libs" "$OV/registry" "$OV/debs"; mkdir -p "$OV/debs" "$OV/root" "$OV/libs" "$OV/registry"
cp -r /usr/lib/libreoffice "$OV/lo"
PKGS=$(apt-get install --dry-run libreoffice-calc 2>/dev/null | sed -n 's/^Inst \([^ ]*\) .*/\1/p')
[ -n "$PKGS" ] || { echo "xls lo_setup: FAILED apt could not name the Calc packages" >&2; exit 3; }
( cd "$OV/debs" && for p in $PKGS; do apt-get download "$p" >/dev/null 2>&1 || echo "xls lo_setup: could not download $p" >&2; done )
for d in "$OV"/debs/*.deb; do dpkg-deb -x "$d" "$OV/root"; done
cp -r "$OV/root/usr/lib/libreoffice/." "$OV/lo/"
find "$OV/root" \( -name '*.so' -o -name '*.so.*' \) -not -path '*/libreoffice/*' -exec cp -a {} "$OV/libs/" \;
cp -rL /etc/libreoffice/registry/. "$OV/registry/" 2>/dev/null || true
[ -f "$OV/lo/share/.registry/calc.xcd" ] && cp "$OV/lo/share/.registry/calc.xcd" "$OV/registry/"
sed -i "s|BRAND_BASE_DIR=file:///usr/lib/libreoffice|BRAND_BASE_DIR=file://$OV/lo|; s|file:///etc/libreoffice/registry|file://$OV/registry|g" "$OV/lo/program/fundamentalrc"
if works "$OV/lo/program/soffice" "$OV/libs" ""; then mkwrap "$OV/lo/program/soffice" "$OV/libs" ""; touch "$OV/ok"; echo "xls lo_setup: Calc overlay works" >&2; echo "$OV/run.sh"; exit 0; fi
echo "xls lo_setup: FAILED the overlay did not convert the probe workbook (a formula 41 -> 42 was expected)" >&2; exit 3
